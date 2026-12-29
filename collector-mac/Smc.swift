import Foundation

// The power controller of the Mac. Reading it needs no administrator rights. Taken from it: how many watts the whole computer uses
// right now (the battery tells the same, but only once a minute), how many fans there are and how fast they turn.
final class Smc {
    private var link: io_connect_t = 0
    private var size: UInt32 = 0
    private(set) var fans: Int?

    init() {
        let s = IOServiceGetMatchingService(kIOMainPortDefault, IOServiceMatching("AppleSMC"))
        guard s != 0 else { return }
        defer { IOObjectRelease(s) }
        guard IOServiceOpen(s, mach_task_self_, 0, &link) == KERN_SUCCESS else { link = 0; return }
        if let n = ask(9, "FNum"), n.load(28) == 1, let r = ask(5, "FNum", 1) { fans = min(8, Int(r[48])) }
        guard let info = ask(9, "PSTR"), info.load(28) == 4, info.load(32) == 0x666c_7420 else { return } // four bytes of the type "flt "
        size = 4
    }

    var watts: Double? {
        guard size > 0, let r = ask(5, "PSTR", size) else { return nil }
        let v = Double(Float(bitPattern: r.load(48)))
        return v.isFinite && v > 0 && v < 400 ? v : nil
    }

    // turns per minute of every fan; a fan that does not answer has none
    var speeds: [Double?] {
        (0..<(fans ?? 0)).map { i in
            guard let info = ask(9, "F\(i)Ac"), info.load(28) == 4, info.load(32) == 0x666c_7420, let r = ask(5, "F\(i)Ac", 4) else { return nil }
            let v = Double(Float(bitPattern: r.load(48)))
            return v.isFinite && v >= 0 && v < 20000 ? v : nil
        }
    }

    // One question about a key of four letters. The message has 80 bytes: the key at 0, its size at 28, its type at 32, the result at 40, the command at 42, the value at 48.
    private func ask(_ command: UInt8, _ key: String, _ size: UInt32 = 0) -> [UInt8]? {
        guard link != 0 else { return nil }
        var q = [UInt8](repeating: 0, count: 80), a = q, n = 80
        q.store(key.utf8.reduce(UInt32(0)) { $0 << 8 | UInt32($1) }, 0); q.store(size, 28); q[42] = command
        guard IOConnectCallStructMethod(link, 2, q, 80, &a, &n) == KERN_SUCCESS, n == 80, a[40] == 0 else { return nil }
        return a
    }
}

private extension Array where Element == UInt8 {
    func load(_ at: Int) -> UInt32 { (0..<4).reduce(UInt32(0)) { $0 | UInt32(self[at + $1]) << (8 * UInt32($1)) } }
    mutating func store(_ v: UInt32, _ at: Int) { for i in 0..<4 { self[at + i] = UInt8(truncatingIfNeeded: v >> (8 * UInt32(i))) } }
}
