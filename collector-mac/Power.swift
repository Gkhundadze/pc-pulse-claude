import Foundation

func registry(_ entry: io_registry_entry_t, _ key: String) -> Any? {
    IORegistryEntryCreateCFProperty(entry, key as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue()
}
func services(_ cls: String, _ body: (io_registry_entry_t) -> Void) {
    var it: io_iterator_t = 0
    guard IOServiceGetMatchingServices(kIOMainPortDefault, IOServiceMatching(cls), &it) == KERN_SUCCESS else { return }
    defer { IOObjectRelease(it) }
    while case let e = IOIteratorNext(it), e != 0 { body(e); IOObjectRelease(e) }
}

// How many watts the parts of the chip use.
final class ChipPower {
    private var sub: IOReportSubscriptionRef?, channels: CFMutableDictionary?, last: CFDictionary?, at = 0.0
    private(set) var watts: [String: Double] = [:] // cpu, gpu, ane, dram; empty when it cannot be read

    init() {
        guard let all = IOReportCopyChannelsInGroup("Energy Model" as CFString, nil, 0, 0, 0) else { return }
        var out: Unmanaged<CFMutableDictionary>?
        sub = IOReportCreateSubscription(nil, all, &out, 0, nil)
        channels = out?.takeRetainedValue()
    }

    func sample(_ now: Double) {
        guard let sub, let channels, let s = IOReportCreateSamples(sub, channels, nil) else { return }
        defer { last = s; at = now }
        guard let last, now - at > 0.05, let d = IOReportCreateSamplesDelta(last, s, nil),
              let list = (d as NSDictionary)["IOReportChannels"] as? [NSDictionary] else { return }
        var r: [String: Double] = [:]
        for c in list {
            let c = c as CFDictionary
            guard let name = IOReportChannelGetChannelName(c) as String? else { continue }
            let key = name == "CPU Energy" ? "cpu" : name == "GPU Energy" ? "gpu" : name.hasPrefix("ANE") ? "ane" : name == "DRAM" ? "dram" : nil
            guard let key else { continue }
            let unit = (IOReportChannelGetUnitLabel(c) as String? ?? "").trimmingCharacters(in: .whitespaces)
            guard let scale = ["mJ": 1e-3, "uJ": 1e-6, "nJ": 1e-9][unit] else { continue }
            r[key, default: 0] += Double(IOReportSimpleGetIntegerValue(c, 0)) * scale / (now - at)
        }
        watts = r
    }
}

// Real sensors only. What cannot be read stays null, nothing is guessed.
final class Sensors {
    private let client: IOHIDEventSystemClient?
    private var list: [(name: String, service: IOHIDServiceClient)] = []
    private(set) var chip: Double?, disk: Double?, battery: Double?

    init() {
        client = IOHIDEventSystemClientCreate(kCFAllocatorDefault)
        guard let client else { return }
        _ = IOHIDEventSystemClientSetMatching(client, ["PrimaryUsagePage": 0xff00, "PrimaryUsage": 5] as CFDictionary)
        for s in IOHIDEventSystemClientCopyServices(client) as? [IOHIDServiceClient] ?? [] {
            if let n = IOHIDServiceClientCopyProperty(s, "Product" as CFString) as? String, n.contains("tdie") || n.hasPrefix("NAND") || n == "gas gauge battery" { list.append((n, s)) }
        }
    }

    func sample() {
        var die: [Double] = [], nand: [Double] = [], cell: [Double] = []
        for (name, s) in list {
            guard let e = IOHIDServiceClientCopyEvent(s, 15, 0, 0) else { continue }
            let c = IOHIDEventGetFloatValue(e, 15 << 16)
            guard c > 5, c < 125 else { continue } // an unused sensor answers with nonsense
            if name.contains("tdie") { die.append(c) } else if name.hasPrefix("NAND") { nand.append(c) } else { cell.append(c) }
        }
        chip = die.max(); disk = nand.max(); battery = cell.max()
    }

    var json: String {
        return "{\"cpu\":null,\"gpu\":null,\"chip\":\(num(chip, 10)),\"disk\":\(num(disk, 10)),\"board\":null,\"battery\":\(num(battery, 10)),\"cpuReal\":false,\"gpuReal\":false,\"chipReal\":\(chip != nil),\"diskReal\":\(disk != nil),\"boardReal\":false,\"zones\":[]}"
    }
}

struct Battery { var pct = 0, ac = false, charging = false, system: Double?, left: Double?, cell: Double? } // watts of the whole computer (once a minute), energy still inside in watt hours, watts into the battery
func readBattery() -> Battery? {
    var b: Battery?
    services("AppleSmartBattery") { e in
        guard let pct = registry(e, "CurrentCapacity") as? Int, let max = registry(e, "MaxCapacity") as? Int, max > 0 else { return }
        let load = (registry(e, "PowerTelemetryData") as? [String: Any])?["SystemLoad"] as? Int
        let mAh = registry(e, "AppleRawCurrentCapacity") as? Int, mV = registry(e, "Voltage") as? Int, mA = (registry(e, "InstantAmperage") as? NSNumber)?.int64Value
        b = Battery(pct: pct * 100 / max, ac: registry(e, "ExternalConnected") as? Bool ?? false, charging: registry(e, "IsCharging") as? Bool ?? false, system: load.flatMap { $0 > 0 && $0 < 200_000 ? Double($0) / 1000 : nil },
                    left: mAh.flatMap { a in mV.map { Double(a) * Double($0) / 1e6 } }, cell: mA.flatMap { a in mV.map { Double(a) * Double($0) / 1e6 } })
    }
    return b
}

// In which socket a cable is plugged in. The socket says only that; what comes through it is told by nobody.
func readPorts() -> String {
    var magsafe = "null", usb: [Int: Bool] = [:]
    for name in ["AppleHPMInterfaceType10", "AppleHPMInterfaceType11", "AppleHPMInterfaceType12"] {
        services(name) { e in
            guard let kind = registry(e, "PortTypeDescription") as? String, let on = registry(e, "ConnectionActive") as? Bool else { return }
            if kind.hasPrefix("MagSafe") { magsafe = "\(on)" } else if kind == "USB-C" { usb[registry(e, "PortNumber") as? Int ?? usb.count + 1] = on }
        }
    }
    return "{\"magsafe\":\(magsafe),\"usbc\":[\(usb.sorted { $0.key < $1.key }.map { "\($0.value)" }.joined(separator: ","))]}"
}

final class Gpu {
    private(set) var name = "Apple GPU", util = 0.0, used: Int64 = 0, byPid: [Int32: Double] = [:]
    private var spent: [UInt64: Int64] = [:], at = 0.0

    func sample(_ now: Double) {
        services("IOAccelerator") { e in
            if let m = registry(e, "model") as? String { name = m }
            guard let s = registry(e, "PerformanceStatistics") as? [String: Any] else { return }
            util = (s["Device Utilization %"] as? NSNumber)?.doubleValue ?? 0
            used = (s["In use system memory"] as? NSNumber)?.int64Value ?? 0
        }
        guard now - at >= 1 else { return }
        var seen: [UInt64: Int64] = [:], use: [Int32: Double] = [:]
        services("IOAccelerator") { e in
            var it: io_iterator_t = 0
            guard IORegistryEntryGetChildIterator(e, kIOServicePlane, &it) == KERN_SUCCESS else { return }
            defer { IOObjectRelease(it) }
            while case let c = IOIteratorNext(it), c != 0 {
                defer { IOObjectRelease(c) }
                guard let apps = registry(c, "AppUsage") as? [[String: Any]], !apps.isEmpty, let who = registry(c, "IOUserClientCreator") as? String, who.hasPrefix("pid "),
                      let pid = Int32(who.dropFirst(4).prefix { $0.isNumber }) else { continue }
                var id: UInt64 = 0
                IORegistryEntryGetRegistryEntryID(c, &id)
                let ns = apps.reduce(Int64(0)) { $0 + (($1["accumulatedGPUTime"] as? NSNumber)?.int64Value ?? 0) }
                seen[id] = ns
                if let old = spent[id], ns > old { use[pid, default: 0] += Double(ns - old) / 1e9 / (now - at) * 100 }
            }
        }
        spent = seen; at = now
        byPid = use.mapValues { min(100, $0) }
    }
}
