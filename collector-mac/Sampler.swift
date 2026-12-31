import AppKit

// Which programs are open, that is, have a mark in the Dock, and which one is in front. One that was quit loses the mark at once,
// even when its process stays for a while. macOS renews this list only for the main thread, elsewhere it stands still.
enum Desk {
    private static let lock = NSLock()
    private static var front: Int32 = -1, open: [Int32] = []
    static func start() { look(); Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { _ in look() } }
    static func now() -> (front: Int32, open: [Int32]) { lock.lock(); defer { lock.unlock() }; return (front, open) }
    private static func look() {
        let w = NSWorkspace.shared, f = w.frontmostApplication?.processIdentifier ?? -1
        let o = w.runningApplications.filter { $0.activationPolicy == .regular && !$0.isTerminated }.map(\.processIdentifier)
        lock.lock(); front = f; open = o; lock.unlock()
    }
}

// One tick per interval: everything macOS shows without administrator rights.
final class Sampler {
    private let cores = ProcessInfo.processInfo.processorCount, total = ProcessInfo.processInfo.physicalMemory
    private let procs = Procs(), power = ChipPower(), sensors = Sensors(), smc = Smc(), gpu = Gpu(), cards = Cards()
    private var prev: [Int32: Proc] = [:], described: [Int32: Int64] = [:], coreOld: [[UInt32]] = [], at = 0.0
    private var shown: [Int32: (cpu: Double, seen: Double, at: Double, share: Double)] = [:]
    private var disk: (read: UInt64, wrote: UInt64, busy: UInt64) = (0, 0, 0), battery: Battery?, mics: [Int32] = [], drives = "[]", ports = "null"

    func loop(_ interval: Double) {
        battery = readBattery()
        Out.emit("{\"type\":\"static\",\"os\":\"mac\",\"cpu\":\(str(sysctlText("machdep.cpu.brand_string"))),\"cores\":\(cores)," +
            "\"fast\":\(sysctlValue("hw.perflevel0.physicalcpu", Int32(0)) ?? 0),\"calm\":\(sysctlValue("hw.perflevel1.physicalcpu", Int32(0)) ?? 0)," +
            "\"ram\":\(total),\"host\":\(str(sysctlText("kern.hostname"))),\"nvidia\":null,\"chassis\":\"\(battery == nil ? "desktop" : "laptop")\",\(describeMac(smc.fans))}")
        cards.onChange = Trace.networkChanged
        at = upTime()
        prev = procs.sample(at); _ = coreLoad(); disk = diskCounters(); power.sample(at); gpu.sample(at); _ = cards.sample(at)
        var n = 0, next = at + interval
        while true {
            Thread.sleep(forTimeInterval: max(0.02, next - upTime()))
            next = max(next + interval, upTime())
            autoreleasepool { tick(n) }
            n += 1
        }
    }

    private func tick(_ n: Int) {
        let now = upTime(), dt = max(0.05, now - at)
        at = now
        let cur = procs.sample(now), load = coreLoad(), all = load.reduce(0, +) / Double(max(1, load.count))
        if n % 2 == 0 { power.sample(now); sensors.sample(); battery = readBattery(); ports = readPorts(); mics = Mics.now() }
        gpu.sample(now)
        let d = diskCounters(), read = Double(d.read &- disk.read) / dt, wrote = Double(d.wrote &- disk.wrote) / dt, busy = min(100, Double(d.busy &- disk.busy) / 1e9 / dt * 100)
        disk = d
        if n % 20 == 0 { drives = readDrives() }

        var fresh: [Proc] = [], rows: [String] = [], cpuSum = 0.0, readSum = 0.0, wroteSum = 0.0, wattSum = 0.0
        for p in cur.values {
            if described[p.pid] != p.start { described[p.pid] = p.start; shown[p.pid] = nil; fresh.append(p) }
            var cpu = 0.0, r = 0.0, w = 0.0, e = 0.0
            if let o = prev[p.pid], o.start == p.start, o.mine == p.mine {
                if p.mine {
                    cpu = max(0, p.cpu - o.cpu) / dt / Double(cores) * 100
                    r = Double(p.read >= o.read ? p.read - o.read : 0) / dt; w = Double(p.wrote >= o.wrote ? p.wrote - o.wrote : 0) / dt
                    e = Double(p.energy >= o.energy ? p.energy - o.energy : 0) / 1e9 / dt
                } else { cpu = slow(p, now) }
            }
            cpuSum += cpu; readSum += r; wroteSum += w; wattSum += e
            rows.append("[\(p.pid),\(num(cpu)),\(p.ram),\(Int64(r)),\(Int64(w)),0,\(num(gpu.byPid[p.pid] ?? 0)),\(num(e, 1000))]")
        }
        // What nobody else did was done by the core of the system. Its disk and energy are therefore what is left over.
        let rest = max(0, (power.watts["cpu"] ?? 0) - wattSum)
        rows.append("[0,\(num(max(0, all - cpuSum))),0,\(Int64(max(0, read - readSum))),\(Int64(max(0, wrote - wroteSum))),0,0,\(num(rest, 1000))]")
        prev = cur
        if described.count > cur.count * 2 + 200 { described = described.filter { cur[$0.key] != nil }; shown = shown.filter { cur[$0.key] != nil } }

        let c = Traffic.open()
        var b = "{\"type\":\"tick\",\"dt\":\(num(dt)),\"cpu\":{\"total\":\(num(all)),\"mhz\":0,\"cores\":[\(load.map { num($0) }.joined(separator: ","))]}"
        b += ",\"mem\":\(memory()),\"disk\":{\"read\":\(num(read)),\"write\":\(num(wrote)),\"active\":\(num(busy)),\"drives\":\(drives)}"
        b += ",\"net\":\(cards.sample(now))"
        b += ",\"gpu\":{\"nv\":null,\"adapters\":[{\"name\":\(str(gpu.name)),\"util\":\(num(gpu.util)),\"used\":\(gpu.used),\"total\":\(total)}]}"
        b += ",\"temps\":\(sensors.json)"
        if let x = battery { b += ",\"battery\":{\"pct\":\(x.pct),\"ac\":\(x.ac),\"charging\":\(x.charging),\"left\":\(num(x.left, 100))}" }
        let w = power.watts
        b += ",\"power\":{\"system\":\(num(smc.watts ?? battery?.system, 1000)),\"cpu\":\(num(w["cpu"], 1000)),\"gpu\":\(num(w["gpu"], 1000)),\"ane\":\(num(w["ane"], 1000)),\"dram\":\(num(w["dram"], 1000)),\"charger\":\(num(battery == nil ? nil : smc.charger, 1000)),\"cell\":\(num(battery == nil ? nil : smc.cell ?? battery?.cell, 1000))}"
        b += ",\"ports\":\(ports)"
        if smc.fans ?? 0 > 0 { b += ",\"fans\":[\(smc.speeds.map { num($0) }.joined(separator: ","))]" }
        let (front, open) = Desk.now()
        let idle = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: CGEventType(rawValue: ~0)!)
        b += ",\"uptime\":\(uptime()),\"fg\":\(front),\"open\":[\(open.map(String.init).joined(separator: ","))],\"mic\":[\(mics.map(String.init).joined(separator: ","))],\"idle\":\(Int64(idle * 1000))"
        // [pid, cpu%, memory, read B/s, write B/s, 0, gpu%, watts]
        b += ",\"procs\":[\(rows.joined(separator: ","))],\"conns\":[\(c.tcp.map { "[\($0.pid),\(str($0.ip)),\($0.port)]" }.joined(separator: ","))],\"udp\":[\(c.udp.map(String.init).joined(separator: ","))]}"

        if n == 0 { fresh.append(Proc(pid: 0, ppid: 0, start: 0)) }
        if !fresh.isEmpty { Out.emit(Procs.describe(fresh).replacingOccurrences(of: "{\"pid\":0,\"ppid\":0,\"name\":\"?\"", with: "{\"pid\":0,\"ppid\":0,\"name\":\"kernel_task\"")) }
        Out.emit(b)
    }

    // ps looks every two seconds and knows hundredths of a second, so the share is counted from look to look.
    private func slow(_ p: Proc, _ now: Double) -> Double {
        guard var s = shown[p.pid] else { shown[p.pid] = (p.cpu, now, now, 0); return 0 }
        if now - s.at >= 1.9 { s.share = max(0, p.cpu - s.cpu) / (now - s.at) / Double(cores) * 100; s.cpu = p.cpu; s.at = now; shown[p.pid] = s }
        return s.share
    }

    private func uptime() -> Int64 {
        guard let t = sysctlValue("kern.boottime", timeval()) else { return 0 }
        return Int64(Date().timeIntervalSince1970) - Int64(t.tv_sec)
    }

    private func coreLoad() -> [Double] {
        var n: natural_t = 0, info: processor_info_array_t?, size: mach_msg_type_number_t = 0
        guard host_processor_info(mach_host_self(), PROCESSOR_CPU_LOAD_INFO, &n, &info, &size) == KERN_SUCCESS, let info else { return [] }
        defer { vm_deallocate(mach_task_self_, vm_address_t(UInt(bitPattern: info)), vm_size_t(size) * 4) }
        let cur = (0..<Int(n)).map { c in (0..<4).map { UInt32(bitPattern: info[c * 4 + $0]) } } // user, system, idle, nice
        defer { coreOld = cur }
        guard coreOld.count == cur.count else { return cur.map { _ in 0 } }
        return zip(cur, coreOld).map { a, b in
            let d = zip(a, b).map { Double($0 &- $1) }, sum = d.reduce(0, +)
            return sum > 0 ? 100 * (1 - d[2] / sum) : 0
        }
    }

    // The same count as in Activity Monitor: memory of programs, memory the system cannot give away, and compressed memory.
    private func memory() -> String {
        var v = vm_statistics64(), n = mach_msg_type_number_t(MemoryLayout<vm_statistics64>.size / 4)
        let ok = withUnsafeMutablePointer(to: &v) { $0.withMemoryRebound(to: integer_t.self, capacity: Int(n)) { host_statistics64(mach_host_self(), HOST_VM_INFO64, $0, &n) } }
        let page = UInt64(vm_kernel_page_size), squeezed = UInt64(v.compressor_page_count) * page
        let used = ok == KERN_SUCCESS ? (UInt64(v.internal_page_count) - min(UInt64(v.purgeable_count), UInt64(v.internal_page_count)) + UInt64(v.wire_count)) * page + squeezed : 0
        let level = sysctlValue("kern.memorystatus_vm_pressure_level", Int32(0)) ?? 0, swap = sysctlValue("vm.swapusage", xsw_usage()) ?? xsw_usage()
        return "{\"total\":\(total),\"used\":\(min(used, total)),\"pressure\":\(level == 1 ? "\"normal\"" : level == 2 ? "\"warn\"" : level == 4 ? "\"critical\"" : "null")," +
            "\"free\":\(sysctlValue("kern.memorystatus_level", Int32(0)) ?? 0),\"compressed\":\(squeezed),\"swap\":\(swap.xsu_used),\"swapTotal\":\(swap.xsu_total)}"
    }

    private func diskCounters() -> (read: UInt64, wrote: UInt64, busy: UInt64) {
        var r: (read: UInt64, wrote: UInt64, busy: UInt64) = (0, 0, 0)
        services("IOBlockStorageDriver") { e in
            guard let s = registry(e, "Statistics") as? [String: Any] else { return }
            func v(_ k: String) -> UInt64 { (s[k] as? NSNumber)?.uint64Value ?? 0 }
            r.read += v("Bytes (Read)"); r.wrote += v("Bytes (Write)"); r.busy += v("Total Time (Read)") + v("Total Time (Write)")
        }
        return r
    }

    private func readDrives() -> String {
        let keys: Set<URLResourceKey> = [.volumeTotalCapacityKey, .volumeAvailableCapacityForImportantUsageKey, .volumeNameKey, .volumeIsLocalKey, .volumeIsReadOnlyKey]
        let list = (FileManager.default.mountedVolumeURLs(includingResourceValuesForKeys: Array(keys), options: .skipHiddenVolumes) ?? []).compactMap { u -> String? in
            guard let v = try? u.resourceValues(forKeys: keys), v.volumeIsLocal == true, let size = v.volumeTotalCapacity, u.path == "/" || v.volumeIsReadOnly == false else { return nil }
            return "{\"name\":\(str(v.volumeName)),\"total\":\(size),\"free\":\(v.volumeAvailableCapacityForImportantUsage ?? 0)}"
        }
        return "[\(list.joined(separator: ","))]"
    }
}
