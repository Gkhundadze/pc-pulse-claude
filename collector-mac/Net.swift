import CoreWLAN
import SystemConfiguration

// Which program exchanges data with which server. nettop belongs to macOS and tells the user's and the system's
// processes alike: sizes and addresses only, never contents.
enum Traffic {
    struct Row { let pid: Int32, udp: Bool, ip: String, port: Int; var n: [UInt64] } // n: bytes in, bytes out, packets in, packets out
    private static let lock = NSLock()
    private static var child: pid_t = 0, stopped = false
    private static var last: [String: Row] = [:], at = 0.0, conns: [Row] = [], fresh = 0.0

    static func start() {
        Thread.detachNewThread {
            while true {
                do { try watch() } catch { Out.error("nettop", error.localizedDescription) }
                lock.lock(); conns = []; last = [:]; at = 0; let end = stopped; lock.unlock()
                if end { return }
                Thread.sleep(forTimeInterval: 3)
            }
        }
    }

    static func stop() {
        lock.lock(); defer { lock.unlock() }
        stopped = true
        if child > 0 { kill(child, SIGTERM) }
    }

    // Connections that are open now, and every program that holds a UDP one.
    static func open() -> (tcp: [Row], udp: Set<Int32>) {
        lock.lock(); defer { lock.unlock() }
        guard upTime() - fresh < 4 else { return ([], []) }
        return (conns.filter { !$0.udp }, Set(conns.filter(\.udp).map(\.pid)))
    }

    private static func watch() throws {
        // Into a pipe nettop writes only when 16 KB have come together, with few connections that is once in four seconds.
        // Into a terminal it writes at once, so it gets one of its own. When this program ends, even by force, the terminal
        // closes and macOS ends nettop too.
        var master: Int32 = -1, slave: Int32 = -1, raw = termios(), input: [Int32] = [-1, -1]
        cfmakeraw(&raw)
        func check(_ code: Int32) throws { if code != 0 { throw NSError(domain: NSPOSIXErrorDomain, code: Int(code)) } }
        try check(openpty(&master, &slave, nil, &raw, nil) == 0 ? 0 : errno)
        defer { close(master) }
        let piped = pipe(&input) == 0 ? 0 : errno // must stay open: with a closed input nettop runs in circles and takes a whole core
        if piped != 0 { close(slave) }
        try check(piped)
        defer { close(input[0]); close(input[1]) }

        var files: posix_spawn_file_actions_t?, attr: posix_spawnattr_t?, pid: pid_t = 0
        posix_spawn_file_actions_init(&files); posix_spawnattr_init(&attr)
        defer { posix_spawn_file_actions_destroy(&files); posix_spawnattr_destroy(&attr) }
        posix_spawnattr_setflags(&attr, Int16(POSIX_SPAWN_CLOEXEC_DEFAULT))
        posix_spawn_file_actions_adddup2(&files, input[0], 0)
        posix_spawn_file_actions_adddup2(&files, slave, 1)
        posix_spawn_file_actions_addopen(&files, 2, "/dev/null", O_WRONLY, 0)
        let args = [Bundle.main.executablePath ?? CommandLine.arguments[0], "--nettop"]
        var argv: [UnsafeMutablePointer<CChar>?] = args.map { strdup($0) } + [nil]
        defer { argv.forEach { free($0) } }
        lock.lock()
        if stopped { lock.unlock(); close(slave); return }
        let code = posix_spawn(&pid, args[0], &files, &attr, &argv, environ)
        child = code == 0 ? pid : 0
        lock.unlock()
        close(slave) // nettop has its own by now, and when it ends the reading below ends too
        try check(code)
        var buffer = Data(), block: [Substring] = [], text = ""
        var chunk = [UInt8](repeating: 0, count: 65536)
        while case let n = read(master, &chunk, chunk.count), n > 0 {
            buffer.append(contentsOf: chunk[0..<n])
            guard let end = buffer.lastIndex(of: 10) else { continue }
            text = String(decoding: buffer[buffer.startIndex...end], as: UTF8.self)
            buffer = Data(buffer[buffer.index(after: end)...])
            for line in text.split(separator: "\n") {
                if line.hasPrefix(",") || line.hasPrefix("time,") { take(block); block = [] } // a heading starts every look
                block.append(line)
            }
            // The last look is complete when nothing follows for a moment, but the next heading comes in a second anyway.
        }
        lock.lock(); child = 0; lock.unlock()
        kill(pid, SIGTERM)
        var status: Int32 = 0
        waitpid(pid, &status, 0)
    }

    // Runs in the new process and becomes nettop. Only the owner of a terminal is told when it closes.
    static func become() -> Never {
        for s in [SIGTERM, SIGPIPE, SIGHUP] { signal(s, SIG_DFL) } // what the collector ignores, nettop would ignore too
        setsid()
        _ = ioctl(1, UInt(TIOCSCTTY), 0)
        let args = ["/usr/bin/nettop", "-L", "0", "-s", "1", "-x", "-n", "-J", "state,bytes_in,bytes_out,packets_in,packets_out"]
        var argv: [UnsafeMutablePointer<CChar>?] = args.map { strdup($0) } + [nil]
        execv(args[0], &argv)
        exit(1)
    }

    private static func take(_ block: [Substring]) {
        guard block.count > 1 else { return }
        let head = block[0].split(separator: ",", omittingEmptySubsequences: false).map(String.init)
        guard let state = head.firstIndex(of: "state") else { return }
        let cols = ["bytes_in", "bytes_out", "packets_in", "packets_out"].map { head.firstIndex(of: $0) ?? -1 }
        guard !cols.contains(-1) else { return }
        var pid: Int32 = 0, now: [String: Row] = [:]
        for line in block.dropFirst() {
            let f = line.split(separator: ",", omittingEmptySubsequences: false)
            guard f.count > cols.max()! else { continue }
            let first = f[0]
            guard let arrow = first.range(of: "<->") else { // "Google Chrome H.61861"
                pid = first.lastIndex(of: ".").flatMap { Int32(first[first.index(after: $0)...]) } ?? 0
                continue
            }
            let udp = first.hasPrefix("udp")
            guard pid > 0, udp || f[state] == "Established" || f[state] == "SynSent", let (ip, port) = address(first[arrow.upperBound...], six: first.dropFirst(3).hasPrefix("6")) ?? (udp ? nameless(first[..<arrow.lowerBound], first[arrow.upperBound...]) : nil) else { continue }
            let n = cols.map { UInt64(f[$0]) ?? 0 }
            now["\(pid) \(first)"] = Row(pid: pid, udp: udp, ip: ip, port: port, n: n)
        }
        let t = upTime()
        lock.lock()
        let old = last, dt = t - at, first = at == 0
        last = now; at = t; fresh = t; conns = Array(now.values)
        lock.unlock()
        if first || dt < 0.2 { return }

        var sum: [String: Row] = [:]
        for (key, r) in now {
            let o = old[key]?.n ?? [0, 0, 0, 0] // a new connection: everything it did is new
            let d = zip(r.n, o).map { $0 >= $1 ? $0 - $1 : $0 }
            guard d[0] + d[1] > 0 else { continue }
            let k = "\(r.pid)|\(r.udp)|\(r.ip)|\(r.port)"
            if sum[k] != nil { for i in 0..<4 { sum[k]!.n[i] += d[i] } } else { sum[k] = Row(pid: r.pid, udp: r.udp, ip: r.ip, port: r.port, n: d) }
        }
        let rows = sum.values.map { r in
            "[\(r.pid),\"\(r.udp ? "UDP" : "TCP")\",\(str(r.ip)),\(r.port),\(r.n.map { String(Int64((Double($0) / dt).rounded())) }.joined(separator: ","))]"
        }
        Out.emit("{\"type\":\"exact\",\"dt\":\(num(dt)),\"net\":[\(rows.joined(separator: ","))],\"disk\":null}") // the disk is already exact in every tick
    }

    // A call may go through a socket that never says who is at the other end, WhatsApp does it so: "udp6 *.64388<->*.*".
    // Its bytes still belong to the program. The address is a star then, and the port is the one on this side.
    private static func nameless(_ here: Substring, _ there: Substring) -> (String, Int)? {
        guard there.hasPrefix("*"), let cut = here.lastIndex(where: { $0 == "." || $0 == ":" }), let port = Int(here[here.index(after: cut)...]), port > 0 else { return nil }
        return ("*", port)
    }

    // "142.250.1.1:443" or "2a00:1450::1.443"; stars, this computer itself and broadcasts are left out
    private static func address(_ s: Substring, six: Bool) -> (String, Int)? {
        guard let cut = s.lastIndex(of: six ? "." : ":"), let port = Int(s[s.index(after: cut)...]), port > 0 else { return nil }
        var ip = String(s[..<cut])
        if let scope = ip.firstIndex(of: "%") { ip = String(ip[..<scope]) }
        if ip.hasPrefix("::ffff:"), ip.contains(".") { ip.removeFirst(7) }
        if ip.contains("*") || ip.hasPrefix("127.") || ip == "::1" || ip == "255.255.255.255" { return nil }
        return (ip, port)
    }
}

final class Cards {
    private struct Count { var n: [UInt64] = [0, 0, 0, 0], up = false, speed: UInt64 = 0 }
    private var known: [(bsd: String, name: String, kind: String)] = [], old: [String: Count] = [:], at = 0.0, slow = -99.0
    private var main: String?, router: String?, signal = "null", rate = 0.0
    var onChange: () -> Void = {}

    func sample(_ now: Double) -> String {
        if now - slow > 5 { slow = now; refresh() }
        let cur = counters(), dt = max(0.05, now - at)
        at = now
        var first = "\"down\":0,\"up\":0,\"pktIn\":0,\"pktOut\":0,\"name\":null,\"kind\":null", cards: [String] = []
        for (bsd, c) in cur {
            let k = known.first { $0.bsd == bsd }
            guard k != nil || bsd == main else { continue }
            let o = old[bsd] ?? c, d = zip(c.n, o.n).map { $0 >= $1 ? Double($0 - $1) / dt : 0 }
            let kind = k?.kind ?? "vpn", rates = "\"down\":\(num(d[0])),\"up\":\(num(d[1])),\"pktIn\":\(num(d[2])),\"pktOut\":\(num(d[3])),\"name\":\(str(k?.name ?? bsd)),\"kind\":\"\(kind)\""
            if bsd == main { first = rates }
            let on = c.up && (bsd == main || hasAddress.contains(bsd))
            if k == nil || (kind == "cable" && !on) { continue } // an unused adapter in the list of macOS is not a socket of this computer
            let speed = kind == "wifi" ? rate * 1e6 : Double(c.speed)
            cards.append("{\(rates),\"on\":\(on),\"speed\":\(on ? num(speed) : "0"),\"signal\":\(kind == "wifi" && on ? signal : "null")}")
        }
        old = cur
        return "{\(first),\"cards\":[\(cards.joined(separator: ","))]}"
    }

    private var hasAddress: Set<String> = []
    private func refresh() {
        known = (SCNetworkInterfaceCopyAll() as? [SCNetworkInterface] ?? []).compactMap { i in
            guard let bsd = SCNetworkInterfaceGetBSDName(i) as String?, let type = SCNetworkInterfaceGetInterfaceType(i) else { return nil }
            let kind = type == kSCNetworkInterfaceTypeIEEE80211 ? "wifi" : type == kSCNetworkInterfaceTypeEthernet ? "cable" : nil
            return kind.map { (bsd, SCNetworkInterfaceGetLocalizedDisplayName(i) as String? ?? bsd, $0) }
        }
        let g = SCDynamicStoreCopyValue(nil, "State:/Network/Global/IPv4" as CFString) as? [String: Any]
        let m = g?["PrimaryInterface"] as? String, r = g?["Router"] as? String
        let changed = m != main || r != router
        main = m; router = r
        if changed { onChange() }

        hasAddress = []
        var list: UnsafeMutablePointer<ifaddrs>?
        if getifaddrs(&list) == 0 {
            var a = list
            while let x = a { if x.pointee.ifa_addr?.pointee.sa_family == UInt8(AF_INET) { hasAddress.insert(String(cString: x.pointee.ifa_name)) }; a = x.pointee.ifa_next }
            freeifaddrs(list)
        }
        // Strength and speed only. The name of the network is not read.
        signal = "null"; rate = 0
        if let w = CWWiFiClient.shared().interface(), w.rssiValue() < 0 { signal = String(max(0, min(100, 2 * (w.rssiValue() + 100)))); rate = w.transmitRate() }
    }

    private func counters() -> [String: Count] {
        var mib = [CTL_NET, PF_ROUTE, 0, 0, NET_RT_IFLIST2, 0], size = 0, res: [String: Count] = [:]
        guard sysctl(&mib, 6, nil, &size, nil, 0) == 0 else { return [:] }
        size += 4096
        var buf = [UInt8](repeating: 0, count: size)
        guard sysctl(&mib, 6, &buf, &size, nil, 0) == 0 else { return [:] }
        buf.withUnsafeBytes { b in
            var at = 0
            while at + MemoryLayout<if_msghdr>.size <= size {
                let len = Int(b.loadUnaligned(fromByteOffset: at, as: UInt16.self))
                if len == 0 { break }
                if Int32(b[at + 3]) == RTM_IFINFO2, at + MemoryLayout<if_msghdr2>.size <= size {
                    let m = b.loadUnaligned(fromByteOffset: at, as: if_msghdr2.self), d = m.ifm_data
                    var name = [CChar](repeating: 0, count: Int(IF_NAMESIZE))
                    if if_indextoname(UInt32(m.ifm_index), &name) != nil {
                        res[String(cString: name)] = Count(n: [d.ifi_ibytes, d.ifi_obytes, d.ifi_ipackets, d.ifi_opackets], up: m.ifm_flags & IFF_RUNNING != 0, speed: d.ifi_baudrate)
                    }
                }
                at += len
            }
        }
        return res
    }
}
