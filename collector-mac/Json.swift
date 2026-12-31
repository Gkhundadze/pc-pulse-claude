import Foundation

// Everything the app hears from the collector is one JSON object per line, the same as from collector/ on Windows.
enum Out {
    private static let lock = NSLock()

    static func emit(_ json: String) {
        let bytes = Array((json + "\n").utf8)
        lock.lock()
        defer { lock.unlock() }
        var at = 0
        while at < bytes.count {
            let n = bytes[at...].withUnsafeBytes { write(1, $0.baseAddress, $0.count) }
            if n < 0 && errno == EINTR { continue }
            if n <= 0 { leave() } // the app went away
            at += n
        }
    }

    static func error(_ place: String, _ text: String) {
        emit("{\"type\":\"error\",\"where\":\(str(place)),\"message\":\(str(text))}")
    }

    static func leave() -> Never { Traffic.stop(); exit(0) }
}

func str(_ s: String?) -> String {
    guard let s else { return "null" }
    var r = "\""
    for c in s.unicodeScalars {
        if c == "\"" || c == "\\" { r += "\\"; r.unicodeScalars.append(c) }
        else if c.value < 32 { r += String(format: "\\u%04x", c.value) }
        else { r.unicodeScalars.append(c) }
    }
    return r + "\""
}

func num(_ d: Double?, _ digits: Double = 100) -> String {
    guard let d else { return "null" }
    guard d.isFinite else { return "0" }
    let r = (d * digits).rounded() / digits
    return r == r.rounded() && abs(r) < 1e15 ? String(Int64(r)) : String(r)
}

func upTime() -> Double { Double(clock_gettime_nsec_np(CLOCK_UPTIME_RAW)) / 1e9 }

func sysctlValue<T>(_ name: String, _ zero: T) -> T? {
    var v = zero, size = MemoryLayout<T>.size
    return withUnsafeMutableBytes(of: &v) { sysctlbyname(name, $0.baseAddress, &size, nil, 0) } == 0 ? v : nil
}
func sysctlText(_ name: String) -> String? {
    var size = 0
    guard sysctlbyname(name, nil, &size, nil, 0) == 0, size > 0 else { return nil }
    var b = [CChar](repeating: 0, count: size)
    return sysctlbyname(name, &b, &size, nil, 0) == 0 ? String(cString: b) : nil
}

// Runs a tool of macOS and returns what it printed.
func run(_ tool: String, _ args: [String]) -> String {
    let p = Process(), pipe = Pipe()
    p.executableURL = URL(fileURLWithPath: tool)
    p.arguments = args
    p.standardOutput = pipe
    p.standardError = FileHandle.nullDevice
    p.standardInput = FileHandle.nullDevice
    do { try p.run() } catch { return "" }
    let d = pipe.fileHandleForReading.readDataToEndOfFile()
    p.waitUntilExit()
    return String(decoding: d, as: UTF8.self)
}
