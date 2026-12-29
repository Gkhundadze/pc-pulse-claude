import AppKit

// pulse-collector                      -> JSON lines on stdout, commands on stdin (the same as collector/ on Windows)
// pulse-collector --disk-test <file>   -> speed of the disk for the stress test
// pulse-collector --nettop             -> becomes nettop, only for the collector itself
if CommandLine.arguments.dropFirst().first == "--nettop" { Traffic.become() }
signal(SIGPIPE, SIG_IGN)
setvbuf(stdout, nil, _IOLBF, 0)
let args = CommandLine.arguments
if args.count == 3, args[1] == "--disk-test" { exit(DiskTest.run(args[2])) }

signal(SIGTERM, SIG_IGN)
let term = DispatchSource.makeSignalSource(signal: SIGTERM, queue: .global())
term.setEventHandler { Out.leave() }
term.resume()

Thread.detachNewThread {
    while let line = readLine() {
        if line.hasPrefix("icon\t") { Icons.request(String(line.dropFirst(5))) }
        else if line.hasPrefix("trace\t") { Trace.request(String(line.dropFirst(6))) }
        else if line == "quit" { break }
    }
    Out.leave()
}

let interval = args.count == 3 && args[1] == "--interval" ? max(0.25, (Double(args[2]) ?? 500) / 1000) : 0.5
Desk.start()
Traffic.start()
Trace.start()
Trace.startRoute()
Thread.detachNewThread { Sampler().loop(interval) }
RunLoop.main.run() // macOS tells which program is in front only to a running main loop
