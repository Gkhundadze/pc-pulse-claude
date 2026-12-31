import Foundation

// Which Mac this is: what its own description says, without administrator rights. Serial numbers stand in the same place; they are not read.
// The name of the account is only for the lid that is drawn on the screen, and never leaves the computer.
func describeMac(_ fans: Int?) -> String {
    func at(_ path: String, _ key: String) -> Any? {
        let e = IORegistryEntryFromPath(kIOMainPortDefault, "IODeviceTree:" + path)
        guard e != 0 else { return nil }
        defer { IOObjectRelease(e) }
        return registry(e, key)
    }
    func text(_ v: Any?) -> String? {
        if let s = v as? String { return s }
        guard let d = v as? Data else { return nil }
        let s = String(decoding: d.prefix { $0 != 0 }, as: UTF8.self)
        return s.isEmpty ? nil : s
    }
    func whole(_ v: Int?) -> String { v.map(String.init) ?? "null" }

    // the colour of the case: four numbers, the last one is the colour as Apple counts them for this model
    var colour: Int?
    if let d = at("/chosen", "housing-color") as? Data, d.count == 16 { colour = d.suffix(4).reversed().reduce(0) { $0 << 8 | Int($1) } }

    // which core belongs to which kind, in the order macOS counts them: "EEEEPPPP"
    var kinds: [Int: String] = [:]
    let cpus = IORegistryEntryFromPath(kIOMainPortDefault, "IODeviceTree:/cpus")
    if cpus != 0 {
        defer { IOObjectRelease(cpus) }
        var it: io_iterator_t = 0
        if IORegistryEntryGetChildIterator(cpus, "IODeviceTree", &it) == KERN_SUCCESS {
            defer { IOObjectRelease(it) }
            while case let c = IOIteratorNext(it), c != 0 {
                if let n = registry(c, "logical-cpu-id") as? Int, let k = text(registry(c, "cluster-type")) { kinds[n] = String(k.prefix(1)) }
                IOObjectRelease(c)
            }
        }
    }
    var cores: Int?
    services("IOAccelerator") { e in if let n = registry(e, "gpu-core-count") as? Int { cores = n } }
    let levels = (0..<4).compactMap { sysctlText("hw.perflevel\($0).name") }
    let first = NSFullUserName().split(separator: " ").first.map(String.init)
    return "\"model\":\(str(sysctlText("hw.model"))),\"product\":\(str(text(at("/product", "product-name")))),\"gpuCores\":\(whole(cores)),\"fans\":\(whole(fans)),\"housing\":\(whole(colour))," +
        "\"kinds\":\(str(kinds.sorted { $0.key < $1.key }.map { $0.value }.joined())),\"levels\":[\(levels.map { str($0) }.joined(separator: ","))],\"account\":\(str(first))"
}
