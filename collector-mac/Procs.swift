import AppKit

struct Proc {
    var pid: Int32, ppid: Int32, start: Int64
    var mine = false                     // macOS shows exact counters only for the user's own processes
    var cpu = 0.0, ram: UInt64 = 0       // seconds of processor time, bytes
    var read: UInt64 = 0, wrote: UInt64 = 0, energy: UInt64 = 0 // bytes, nanojoules
}

final class Procs {
    private static let ticks: Double = { // processor time is counted in ticks of the chip's clock
        var t = mach_timebase_info_data_t()
        mach_timebase_info(&t)
        return Double(t.numer) / Double(t.denom) / 1e9
    }()
    private var others: [Int32: (cpu: Double, ram: UInt64)] = [:], othersAt = -99.0

    func sample(_ now: Double) -> [Int32: Proc] {
        var mib = [CTL_KERN, KERN_PROC, KERN_PROC_ALL], size = 0
        guard sysctl(&mib, 3, nil, &size, nil, 0) == 0 else { return [:] }
        size += 64 * MemoryLayout<kinfo_proc>.stride
        var list = [kinfo_proc](repeating: kinfo_proc(), count: size / MemoryLayout<kinfo_proc>.stride)
        guard sysctl(&mib, 3, &list, &size, nil, 0) == 0 else { return [:] }
        if now - othersAt > 2 { readOthers(); othersAt = now }

        var res: [Int32: Proc] = [:]
        for k in list.prefix(size / MemoryLayout<kinfo_proc>.stride) where k.kp_proc.p_pid > 0 {
            let t = k.kp_proc.p_un.__p_starttime
            var p = Proc(pid: k.kp_proc.p_pid, ppid: k.kp_eproc.e_ppid, start: Int64(t.tv_sec) * 1_000_000 + Int64(t.tv_usec))
            var u = rusage_info_v6()
            let ok = withUnsafeMutablePointer(to: &u) { $0.withMemoryRebound(to: rusage_info_t?.self, capacity: 1) { proc_pid_rusage(p.pid, RUSAGE_INFO_V6, $0) } }
            if ok == 0 {
                p.mine = true
                p.cpu = Double(u.ri_user_time + u.ri_system_time) * Procs.ticks
                p.ram = u.ri_phys_footprint
                p.read = u.ri_diskio_bytesread; p.wrote = u.ri_diskio_byteswritten; p.energy = u.ri_energy_nj
            } else if let o = others[p.pid] { p.cpu = o.cpu; p.ram = o.ram }
            res[p.pid] = p
        }
        return res
    }

    // Processes of the system itself: ps may see their processor time and memory, but not their disk or energy.
    private func readOthers() {
        others.removeAll(keepingCapacity: true)
        for line in run("/bin/ps", ["-axo", "pid=,rss=,time="]).split(separator: "\n") {
            let f = line.split(separator: " ")
            guard f.count == 3, let pid = Int32(f[0]), let kb = UInt64(f[1]) else { continue }
            others[pid] = (f[2].split(separator: ":").reduce(0) { $0 * 60 + (Double($1) ?? 0) }, kb * 1024) // [hours:]minutes:seconds
        }
    }

    // ---------------------------------------------------------------- who is it
    private static let responsible: (@convention(c) (Int32) -> Int32)? = {
        guard let f = dlsym(UnsafeMutableRawPointer(bitPattern: -2), "responsibility_get_pid_responsible_for_pid") else { return nil }
        return unsafeBitCast(f, to: (@convention(c) (Int32) -> Int32).self)
    }()

    static func path(_ pid: Int32) -> String? {
        var b = [CChar](repeating: 0, count: 4096)
        return proc_pidpath(pid, &b, 4096) > 0 ? String(cString: b) : nil
    }

    // The outermost bundle: "Google Chrome Helper.app" lies inside "Google Chrome.app".
    static func bundle(_ path: String) -> String? {
        guard let r = path.range(of: ".app/") else { return nil }
        return String(path[..<r.lowerBound]) + ".app"
    }

    static func isSystem(_ path: String) -> Bool {
        var p = path
        for start in ["/System/Volumes/Preboot/Cryptexes/App", "/System/Cryptexes/App"] where p.hasPrefix(start) { p.removeFirst(start.count) }
        if p.hasPrefix("/System/Applications/") || p.hasPrefix("/System/Library/CoreServices/Finder.app/") { return false }
        return ["/System/", "/usr/libexec/", "/usr/sbin/", "/usr/bin/", "/bin/", "/sbin/", "/Library/Apple/"].contains { p.hasPrefix($0) }
    }

    private static var names: [String: (id: String?, name: String)] = [:]
    static func about(_ app: String) -> (id: String?, name: String) {
        if let n = names[app] { return n }
        let i = Bundle(path: app)?.infoDictionary
        let file = ((app as NSString).lastPathComponent as NSString).deletingPathExtension
        let n = (i?["CFBundleIdentifier"] as? String, (i?["CFBundleDisplayName"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? (i?["CFBundleName"] as? String) ?? file)
        names[app] = n
        return n
    }

    // One program, one figure: the helper belongs to the bundle it lies in, a part of the system to the program it works for.
    static func describe(_ list: [Proc]) -> String {
        let items = list.map { p -> String in
            let path = Procs.path(p.pid)
            let system = path.map(isSystem) ?? true
            var app = system ? nil : path.flatMap(bundle)
            let who = responsible?(p.pid) ?? 0
            if app == nil, who > 0, who != p.pid, let w = Procs.path(who), !isSystem(w) { app = bundle(w) }
            let info = app.map(about)
            var b = [CChar](repeating: 0, count: 256)
            let short = proc_name(p.pid, &b, 256) > 0 ? String(cString: b) : nil
            let name = path.map { ($0 as NSString).lastPathComponent } ?? short ?? "?"
            return "{\"pid\":\(p.pid),\"ppid\":\(p.ppid),\"name\":\(str(name)),\"path\":\(str(path)),\"desc\":\(str(info?.name)),\"company\":null,\"product\":null," +
                "\"for\":\(who),\"app\":\(str(info?.id)),\"appPath\":\(str(app)),\"system\":\(system)}"
        }
        return "{\"type\":\"procinfo\",\"items\":[\(items.joined(separator: ","))]}"
    }
}

// Program icons as PNG, 128 pixels.
enum Icons {
    private static let queue = DispatchQueue(label: "icons")
    static func request(_ path: String) {
        queue.async {
            autoreleasepool {
                var png: String?
                if let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 128, pixelsHigh: 128, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0),
                   FileManager.default.fileExists(atPath: path) {
                    NSGraphicsContext.saveGraphicsState()
                    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
                    NSWorkspace.shared.icon(forFile: path).draw(in: NSRect(x: 0, y: 0, width: 128, height: 128))
                    NSGraphicsContext.restoreGraphicsState()
                    png = rep.representation(using: .png, properties: [:])?.base64EncodedString()
                }
                Out.emit("{\"type\":\"icon\",\"path\":\(str(path)),\"png\":\(str(png))}")
            }
        }
    }
}
