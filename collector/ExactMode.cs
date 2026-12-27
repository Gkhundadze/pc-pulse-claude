using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Pipes;
using System.Net;
using System.Net.NetworkInformation;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace PcPulse
{
    // Elevated helper. Listens to the kernel's own network events (ETW), so every byte
    // is attributed to the exact program and server. Reads sizes and addresses only,
    // never packet contents. It accepts no commands; it only writes to the pipe.
    internal static class ExactMode
    {
        private const string Session = "PcPulse-Network";
        private static Guid KernelNetwork = new Guid("7DD42A49-5329-4832-8DFD-43D979153A88");

        private sealed class Flow { public long In, Out, PktIn, PktOut; }
        private static Dictionary<string, Flow> _flows = new Dictionary<string, Flow>();
        private static readonly object Lock = new object();
        private static HashSet<IPAddress> _local = new HashSet<IPAddress>();
        private static Native.EventRecordCallback _cb; // must stay referenced
        private static IntPtr _props, _flush;
        private static ulong _consumer;

        public static int Run(string pipeName, Action<Stream> setOut)
        {
            NamedPipeClientStream pipe = new NamedPipeClientStream(".", pipeName, PipeDirection.InOut, PipeOptions.None);
            try { pipe.Connect(5000); }
            catch (TimeoutException) { return 2; }
            setOut(pipe);

            uint rc = StartSession();
            if (rc != 0)
            {
                Program.Emit("{\"type\":\"exact-failed\",\"code\":" + rc + "}");
                return 1;
            }
            AppDomain.CurrentDomain.ProcessExit += delegate { StopSession(); };
            RefreshLocal();

            Thread consumer = new Thread(Consume);
            consumer.IsBackground = true;
            consumer.Start();
            Program.Emit("{\"type\":\"exact-ready\"}");
            DnsCache.Start(); // recent Windows builds only show the DNS cache to administrators

            IntPtr buf = IntPtr.Zero;
            int len = 1 << 20;
            Dictionary<int, long[]> prev = null;
            DateTime last = DateTime.UtcNow;
            int n = 0;
            while (true)
            {
                Thread.Sleep((int)Math.Max(100, 950 - (DateTime.UtcNow - last).TotalMilliseconds)); // Emit exits the process when the pipe closes
                Native.ControlTraceW(0, Session, _flush, 3); // EVENT_TRACE_CONTROL_FLUSH: Windows hands over what it still keeps in its buffers
                Thread.Sleep(50);
                DateTime now = DateTime.UtcNow;
                double dt = Math.Max(0.05, (now - last).TotalSeconds);
                last = now;
                if (++n % 15 == 0) RefreshLocal();

                Dictionary<string, Flow> flows;
                lock (Lock) { flows = _flows; _flows = new Dictionary<string, Flow>(); }
                StringBuilder b = new StringBuilder("{\"type\":\"exact\",\"dt\":" + Json.Num(dt) + ",\"net\":[");
                bool first = true;
                foreach (KeyValuePair<string, Flow> kv in flows)
                {
                    string[] k = kv.Key.Split('|'); // pid|proto|ip|port
                    if (!first) b.Append(',');
                    first = false;
                    b.Append('[').Append(k[0]).Append(",\"").Append(k[1]).Append("\",\"").Append(k[2]).Append("\",").Append(k[3]).Append(',')
                     .Append((long)(kv.Value.In / dt)).Append(',').Append((long)(kv.Value.Out / dt)).Append(',')
                     .Append((long)Math.Round(kv.Value.PktIn / dt)).Append(',').Append((long)Math.Round(kv.Value.PktOut / dt)).Append(']');
                }
                b.Append("],\"disk\":");
                Dictionary<int, long[]> cur = DiskCounters(ref buf, ref len);
                if (cur == null) b.Append("null");
                else
                {
                    b.Append('[');
                    first = true;
                    if (prev != null)
                        foreach (KeyValuePair<int, long[]> kv in cur)
                        {
                            long[] o;
                            if (!prev.TryGetValue(kv.Key, out o) || o[2] != kv.Value[2]) o = new long[3]; // it has just started, so everything it did is new
                            long r = (long)((kv.Value[0] - o[0]) / dt), w = (long)((kv.Value[1] - o[1]) / dt);
                            if (r <= 0 && w <= 0) continue;
                            if (!first) b.Append(',');
                            first = false;
                            b.Append('[').Append(kv.Key).Append(',').Append(r).Append(',').Append(w).Append(']');
                        }
                    b.Append(']');
                    prev = cur;
                }
                Program.Emit(b.Append('}').ToString());
            }
        }

        // SystemFullProcessInformation appends real per-process disk counters after the thread array.
        private static Dictionary<int, long[]> DiskCounters(ref IntPtr buf, ref int len)
        {
            IntPtr p = Sampler.QueryProcesses(Native.SystemFullProcessInformation, ref buf, ref len);
            if (p == IntPtr.Zero) return null;
            Dictionary<int, long[]> res = new Dictionary<int, long[]>();
            int head = Marshal.SizeOf(typeof(Native.SYSTEM_PROCESS_INFORMATION));
            while (true)
            {
                uint next = (uint)Marshal.ReadInt32(p);
                int threads = Marshal.ReadInt32(p, 4);
                int ext = head + threads * 136; // SYSTEM_EXTENDED_THREAD_INFORMATION
                if (next == 0 || ext + 16 <= next)
                    res[(int)Marshal.ReadInt64(p, 80)] = new long[] { Marshal.ReadInt64(p, ext), Marshal.ReadInt64(p, ext + 8), Marshal.ReadInt64(p, 32) };
                if (next == 0) break;
                p = IntPtr.Add(p, (int)next);
            }
            return res;
        }

        private static void RefreshLocal()
        {
            HashSet<IPAddress> set = new HashSet<IPAddress>();
            foreach (NetworkInterface ni in NetworkInterface.GetAllNetworkInterfaces())
                foreach (UnicastIPAddressInformation u in ni.GetIPProperties().UnicastAddresses)
                {
                    IPAddress a = u.Address;
                    if (a.AddressFamily == System.Net.Sockets.AddressFamily.InterNetworkV6) a = new IPAddress(a.GetAddressBytes()); // drop scope id
                    set.Add(a);
                }
            _local = set;
        }

        // ---------------------------------------------------------------- ETW session
        private static uint StartSession()
        {
            int size = Marshal.SizeOf(typeof(Native.EVENT_TRACE_PROPERTIES)), total = size + 1024;
            _props = Marshal.AllocHGlobal(total);
            uint rc = 0;
            ulong session = 0;
            for (int attempt = 0; attempt < 2; attempt++)
            {
                for (int i = 0; i < total; i++) Marshal.WriteByte(_props, i, 0);
                Native.EVENT_TRACE_PROPERTIES p = new Native.EVENT_TRACE_PROPERTIES();
                p.Wnode.BufferSize = (uint)total;
                p.Wnode.Flags = 0x00020000; // WNODE_FLAG_TRACED_GUID
                p.Wnode.ClientContext = 1;
                p.BufferSize = 64;
                p.MinimumBuffers = 8;
                p.MaximumBuffers = 64;
                p.LogFileMode = 0x100;      // EVENT_TRACE_REAL_TIME_MODE
                p.FlushTimer = 1;
                p.LoggerNameOffset = (uint)size;
                Marshal.StructureToPtr(p, _props, false);
                rc = Native.StartTraceW(out session, Session, _props);
                if (rc != 183) break;       // ERROR_ALREADY_EXISTS: a previous run was killed
                Native.ControlTraceW(0, Session, _props, 1);
            }
            if (rc != 0) return rc;
            byte[] copy = new byte[total]; // Windows writes into this block at every call, so stopping keeps its own
            Marshal.Copy(_props, copy, 0, total);
            _flush = Marshal.AllocHGlobal(total);
            Marshal.Copy(copy, 0, _flush, total);
            rc = Native.EnableTraceEx2(session, ref KernelNetwork, 1, 5, 0, 0, 0, IntPtr.Zero);
            if (rc != 0) StopSession();
            return rc;
        }

        private static void StopSession()
        {
            if (_consumer != 0) { Native.CloseTrace(_consumer); _consumer = 0; }
            Native.ControlTraceW(0, Session, _props, 1);
        }

        private static void Consume()
        {
            IntPtr log = Marshal.AllocHGlobal(Native.LOGFILE_SIZE);
            for (int i = 0; i < Native.LOGFILE_SIZE; i++) Marshal.WriteByte(log, i, 0);
            _cb = OnEvent;
            Marshal.WriteIntPtr(log, Native.LOGFILE_OFF_LOGGERNAME, Marshal.StringToHGlobalUni(Session));
            Marshal.WriteInt32(log, Native.LOGFILE_OFF_MODE, 0x100 | 0x10000000); // real time | event record
            Marshal.WriteIntPtr(log, Native.LOGFILE_OFF_CALLBACK, Marshal.GetFunctionPointerForDelegate(_cb));
            _consumer = Native.OpenTraceW(log);
            if (_consumer == ulong.MaxValue)
            {
                _consumer = 0;
                Program.Emit("{\"type\":\"exact-failed\",\"code\":" + Marshal.GetLastWin32Error() + "}");
                Environment.Exit(1);
            }
            Native.ProcessTrace(new ulong[] { _consumer }, 1, IntPtr.Zero, IntPtr.Zero);
        }

        private static void OnEvent(IntPtr rec)
        {
            // Event ids of Microsoft-Windows-Kernel-Network data transfer events.
            int id = (ushort)Marshal.ReadInt16(rec, 40);
            bool v6 = id == 26 || id == 27 || id == 58 || id == 59;
            bool send = id == 10 || id == 26 || id == 42 || id == 58;
            bool recv = id == 11 || id == 27 || id == 43 || id == 59;
            if (!send && !recv) return;
            int len = (ushort)Marshal.ReadInt16(rec, 86);
            if (len < (v6 ? 44 : 20)) return;
            IntPtr d = Marshal.ReadIntPtr(rec, 96);
            int pid = Marshal.ReadInt32(d);
            long bytes = (uint)Marshal.ReadInt32(d, 4);
            IPAddress da, sa;
            int ports;
            if (v6)
            {
                byte[] x = new byte[16], y = new byte[16];
                Marshal.Copy(IntPtr.Add(d, 8), x, 0, 16);
                Marshal.Copy(IntPtr.Add(d, 24), y, 0, 16);
                da = new IPAddress(x); sa = new IPAddress(y);
                ports = 40;
            }
            else
            {
                da = new IPAddress((long)(uint)Marshal.ReadInt32(d, 8));
                sa = new IPAddress((long)(uint)Marshal.ReadInt32(d, 12));
                ports = 16;
            }
            int dport = Connections.Port(d, ports), sport = Connections.Port(d, ports + 2);
            // "destination" is the far end for most events, but some receive events carry it as source
            bool swap = _local.Contains(da) && !_local.Contains(sa);
            IPAddress remote = swap ? sa : da;
            int port = swap ? sport : dport;
            if (IPAddress.IsLoopback(remote) || _local.Contains(remote)) return;
            if (remote.IsIPv4MappedToIPv6) remote = remote.MapToIPv4();

            string key = pid + "|" + (id >= 42 ? "UDP" : "TCP") + "|" + remote + "|" + port;
            lock (Lock)
            {
                Flow f;
                if (!_flows.TryGetValue(key, out f)) _flows[key] = f = new Flow();
                if (send) { f.Out += bytes; f.PktOut++; } else { f.In += bytes; f.PktIn++; }
            }
        }
    }
}
