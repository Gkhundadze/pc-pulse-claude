import CoreAudio

// Which programs listen to a microphone now. Only the fact, never the sound: macOS tells it to everybody, without a permission.
enum Mics {
    static func now() -> [Int32] {
        guard #available(macOS 14.2, *) else { return [] }
        var a = address(kAudioHardwarePropertyProcessObjectList), size: UInt32 = 0
        let system = AudioObjectID(kAudioObjectSystemObject)
        guard AudioObjectGetPropertyDataSize(system, &a, 0, nil, &size) == noErr, size > 0 else { return [] }
        var list = [AudioObjectID](repeating: 0, count: Int(size) / MemoryLayout<AudioObjectID>.size)
        guard AudioObjectGetPropertyData(system, &a, 0, nil, &size, &list) == noErr else { return [] }
        return list.prefix(Int(size) / MemoryLayout<AudioObjectID>.size).compactMap { o in
            read(o, kAudioProcessPropertyIsRunningInput, UInt32(0)) == 1 ? read(o, kAudioProcessPropertyPID, Int32(0)) : nil
        }
    }
    private static func address(_ s: AudioObjectPropertySelector) -> AudioObjectPropertyAddress {
        AudioObjectPropertyAddress(mSelector: s, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
    }
    private static func read<T: BinaryInteger>(_ o: AudioObjectID, _ s: AudioObjectPropertySelector, _ zero: T) -> T? {
        var a = address(s), v = zero, n = UInt32(MemoryLayout<T>.size)
        return withUnsafeMutablePointer(to: &v) { AudioObjectGetPropertyData(o, &a, 0, nil, &n, $0) } == noErr ? v : nil
    }
}
