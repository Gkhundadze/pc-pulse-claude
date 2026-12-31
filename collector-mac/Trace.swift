import Foundation

// Which machines does the data pass? /usr/sbin/traceroute belongs to macOS and may send such packets without a password.
enum Trace {
    private static let gate = NSCondition()
    private static var wanted: [String] = [], again = false

    static func request(_ ip: String) {
        var a = in_addr(), b = in6_addr()
        guard inet_pton(AF_INET, ip, &a) == 1 || inet_pton(AF_INET6, ip, &b) == 1 else { return } // it becomes an argument of a command
        gate.lock(); if wanted.count < 64 { wanted.append(ip) }; gate.signal(); gate.unlock()
    }

    static func start() {
        Thread.detachNewThread {
            while true {
                gate.lock(); while wanted.isEmpty { gate.wait() }; let ip = wanted.removeFirst(); gate.unlock()
                let (hops, end) = ask(ip, steps: 22, tries: 1, silent: 9) { _ in false }
                let list = hops.map { "[\($0.step),\(str($0.ip)),\(num($0.ms))]" }.joined(separator: ",")
                Out.emit("{\"type\":\"trace\",\"ip\":\(str(ip)),\"hops\":[\(list)],\"end\":\(num(end))}")
                Thread.sleep(forTimeInterval: 3.2)
            }
        }
    }

    // The provider: the first public address on the way out. Nothing gets further than that.
    static func startRoute() {
        Thread.detachNewThread {
            Thread.sleep(forTimeInterval: 2.5)
            while true {
                var found = false
                if let target = Traffic.open().tcp.first(where: { isPublic($0.ip) })?.ip {
                    let (hops, end) = ask(target, steps: 8, tries: 3, silent: 8, until: isPublic)
                    var all = hops.map { ($0.ip, $0.ms) }
                    if let end { all.append((target, end)) }
                    found = all.contains { isPublic($0.0) }
                    if !all.isEmpty { Out.emit("{\"type\":\"route\",\"hops\":[\(all.map { "[\(str($0.0)),\(num($0.1))]" }.joined(separator: ","))]}") }
                }
                for _ in 0..<(found ? 300 : 15) {
                    Thread.sleep(forTimeInterval: 2)
                    gate.lock(); let go = again; again = false; gate.unlock()
                    if go { Thread.sleep(forTimeInterval: 4); break } // another network: look again once it has settled
                }
            }
        }
    }
    static func networkChanged() { gate.lock(); again = true; gate.unlock() }

    private static func ask(_ ip: String, steps: Int, tries: Int, silent: Int, until: (String) -> Bool) -> (hops: [(step: Int, ip: String, ms: Double)], end: Double?) {
        let p = Process(), pipe = Pipe()
        p.executableURL = URL(fileURLWithPath: ip.contains(":") ? "/usr/sbin/traceroute6" : "/usr/sbin/traceroute")
        p.arguments = ["-I", "-n", "-q", String(tries), "-w", "1", "-m", String(steps), ip]
        p.standardOutput = pipe
        p.standardError = FileHandle.nullDevice
        p.standardInput = FileHandle.nullDevice
        do { try p.run() } catch { Out.error("trace", error.localizedDescription); return ([], nil) }
        defer { if p.isRunning { p.terminate() }; p.waitUntilExit() }

        var hops: [(step: Int, ip: String, ms: Double)] = [], quiet = 0, buffer = Data()
        while case let d = pipe.fileHandleForReading.availableData, !d.isEmpty {
            buffer.append(d)
            while let nl = buffer.firstIndex(of: 10) {
                let f = String(decoding: buffer[buffer.startIndex..<nl], as: UTF8.self).split(separator: " ").map(String.init)
                buffer = Data(buffer[buffer.index(after: nl)...])
                guard let step = f.first.flatMap(Int.init) else { continue }
                let who = f.dropFirst().first { $0.contains(".") && Double($0) == nil || $0.contains(":") }
                let ms = zip(f, f.dropFirst()).compactMap { $1 == "ms" ? Double($0) : nil }.min()
                guard let who, let ms else { quiet += 1; if quiet >= silent { return (hops, nil) }; continue }
                quiet = 0
                if who == ip { return (hops, ms) }
                hops.append((step, who, ms))
                if until(who) { return (hops, nil) }
            }
        }
        return (hops, nil)
    }

    static func isPublic(_ ip: String) -> Bool {
        let p = ip.split(separator: ".").compactMap { Int($0) }
        guard p.count == 4 else { return false }
        if p[0] == 0 || p[0] == 10 || p[0] == 127 || p[0] >= 224 { return false }
        if p[0] == 192 && p[1] == 168 || p[0] == 169 && p[1] == 254 { return false }
        return !(p[0] == 172 && p[1] >= 16 && p[1] < 32 || p[0] == 100 && p[1] >= 64 && p[1] < 128)
    }
}
