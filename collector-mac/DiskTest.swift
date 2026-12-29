import Foundation

// pulse-collector --disk-test <file>: how fast the disk really is. macOS keeps files in memory, so the test goes past that
// memory (F_NOCACHE). At most 8 GB are written, so that the test does not wear out the SSD; after that it only reads.
enum DiskTest {
    static func run(_ file: String) -> Int32 {
        let block = 4 << 20, lanes = 4, size = 1 << 30, most = 8 << 30
        let fd = open(file, O_RDWR | O_CREAT | O_EXCL | O_NOFOLLOW, 0o600)
        guard fd >= 0 else { return fail("open") }
        unlink(file) // the file disappears by itself, however the test ends
        var s = statfs()
        guard fstatfs(fd, &s) == 0, UInt64(s.f_bavail) * UInt64(s.f_bsize) > 4 << 30 else { return fail("less than 4 GB free") }
        guard fcntl(fd, F_NOCACHE, 1) == 0 else { return fail("F_NOCACHE") }
        Thread.detachNewThread { while readLine() != nil {}; exit(0) } // the app went away

        var buffers: [UnsafeMutableRawPointer] = []
        for _ in 0..<lanes {
            let b = UnsafeMutableRawPointer.allocate(byteCount: block, alignment: 16384)
            arc4random_buf(b, block) // the disk cannot make random data smaller
            buffers.append(b)
        }
        var wrote = 0
        while true {
            if wrote < most {
                guard pass(fd, size, block, buffers, "write", { pwrite(fd, $0, block, $1) }) else { return fail("write") }
                wrote += size
            }
            guard pass(fd, size, block, buffers, "read", { pread(fd, $0, block, $1) }) else { return fail("read") }
        }
    }

    private static func pass(_ fd: Int32, _ size: Int, _ block: Int, _ buffers: [UnsafeMutableRawPointer], _ name: String, _ io: @escaping (UnsafeMutableRawPointer, off_t) -> Int) -> Bool {
        let lanes = buffers.count, part = size / 4
        for p in 0..<4 {
            let t = upTime(), bad = UnsafeMutablePointer<Bool>.allocate(capacity: lanes)
            bad.initialize(repeating: false, count: lanes)
            defer { bad.deallocate() }
            DispatchQueue.concurrentPerform(iterations: lanes) { lane in
                for i in stride(from: lane, to: part / block, by: lanes) where io(buffers[lane], off_t(p * part + i * block)) != block { bad[lane] = true }
            }
            if (0..<lanes).contains(where: { bad[$0] }) { return false }
            if name == "write" && fsync(fd) != 0 { return false }
            Out.emit("{\"\(name)\":\(part),\"sec\":\(num(upTime() - t, 1e6))}")
        }
        return true
    }

    private static func fail(_ why: String) -> Int32 { Out.emit("{\"err\":\(str(why))}"); return 1 }
}
