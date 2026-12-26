using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace PcPulse
{
    // Who is connected to whom. Loopback and listening sockets are skipped.
    internal static class Connections
    {
        public static void Append(StringBuilder b)
        {
            b.Append('[');
            bool first = true;
            Tcp(b, 2, 24, ref first);
            Tcp(b, 23, 56, ref first);
            b.Append(']');
        }

        private static void Tcp(StringBuilder b, int af, int row, ref bool first)
        {
            int size = 0;
            Native.GetExtendedTcpTable(IntPtr.Zero, ref size, false, af, Native.TCP_TABLE_OWNER_PID_ALL, 0);
            if (size == 0) return;
            size += 4096;
            IntPtr buf = Marshal.AllocHGlobal(size);
            try
            {
                if (Native.GetExtendedTcpTable(buf, ref size, false, af, Native.TCP_TABLE_OWNER_PID_ALL, 0) != 0) return;
                int count = Marshal.ReadInt32(buf);
                for (int i = 0; i < count; i++)
                {
                    IntPtr r = IntPtr.Add(buf, 4 + i * row);
                    IPAddress remote; int port, pid, state;
                    if (af == 2)
                    {
                        // state, localAddr, localPort, remoteAddr, remotePort, pid
                        state = Marshal.ReadInt32(r);
                        remote = new IPAddress((long)(uint)Marshal.ReadInt32(r, 12));
                        port = Port(r, 16);
                        pid = Marshal.ReadInt32(r, 20);
                    }
                    else
                    {
                        // localAddr[16], localScope, localPort, remoteAddr[16], remoteScope, remotePort, state, pid
                        byte[] a = new byte[16];
                        Marshal.Copy(IntPtr.Add(r, 24), a, 0, 16);
                        remote = new IPAddress(a);
                        port = Port(r, 44);
                        state = Marshal.ReadInt32(r, 48);
                        pid = Marshal.ReadInt32(r, 52);
                    }
                    if (state != 5 && state != 3) continue; // ESTABLISHED, SYN_SENT
                    if (remote.IsIPv4MappedToIPv6) remote = remote.MapToIPv4();
                    if (IPAddress.IsLoopback(remote)) continue;
                    if (!first) b.Append(',');
                    first = false;
                    b.Append('[').Append(pid).Append(",\"").Append(remote).Append("\",").Append(port).Append(']');
                }
            }
            finally { Marshal.FreeHGlobal(buf); }
        }

        // Programs holding a UDP socket (calls, games, modern web video). Windows lists no remote address for these.
        public static void AppendUdp(StringBuilder b)
        {
            HashSet<int> pids = new HashSet<int>();
            Udp(pids, 2, 12, 8);
            Udp(pids, 23, 28, 24);
            b.Append('[').Append(string.Join(",", pids)).Append(']');
        }

        private static void Udp(HashSet<int> pids, int af, int row, int pidOff)
        {
            int size = 0;
            Native.GetExtendedUdpTable(IntPtr.Zero, ref size, false, af, Native.UDP_TABLE_OWNER_PID, 0);
            if (size == 0) return;
            size += 4096;
            IntPtr buf = Marshal.AllocHGlobal(size);
            try
            {
                if (Native.GetExtendedUdpTable(buf, ref size, false, af, Native.UDP_TABLE_OWNER_PID, 0) != 0) return;
                int count = Marshal.ReadInt32(buf);
                for (int i = 0; i < count; i++)
                {
                    IntPtr r = IntPtr.Add(buf, 4 + i * row);
                    if (af == 2 && Marshal.ReadByte(r) == 127) continue; // loopback
                    pids.Add(Marshal.ReadInt32(r, pidOff));
                }
            }
            finally { Marshal.FreeHGlobal(buf); }
        }

        public static int Port(IntPtr p, int off)
        {
            return (Marshal.ReadByte(p, off) << 8) | Marshal.ReadByte(p, off + 1);
        }
    }

    // Windows' own DNS cache: turns 142.250.x.x into a site name without asking anyone.
    internal static class DnsCache
    {
        private static readonly Dictionary<string, DateTime> Seen = new Dictionary<string, DateTime>();
        private static readonly Dictionary<string, string> Known = new Dictionary<string, string>();

        public static void Start()
        {
            Thread t = new Thread(delegate()
            {
                while (true)
                {
                    try { Poll(); }
                    catch (EntryPointNotFoundException) { return; }
                    catch (Exception e) { Program.EmitError("dns", e); }
                    Thread.Sleep(3000);
                }
            });
            t.IsBackground = true;
            t.Start();
        }

        private static void Poll()
        {
            IntPtr head;
            if (!Native.DnsGetCacheDataTable(out head)) return;
            List<KeyValuePair<string, ushort>> names = new List<KeyValuePair<string, ushort>>();
            while (head != IntPtr.Zero)
            {
                IntPtr next = Marshal.ReadIntPtr(head), name = Marshal.ReadIntPtr(head, 8);
                ushort type = (ushort)Marshal.ReadInt16(head, 16);
                if (type == 1 || type == 28) names.Add(new KeyValuePair<string, ushort>(Marshal.PtrToStringUni(name), type));
                Native.DnsFree(name, 0);
                Native.DnsFree(head, 0);
                head = next;
            }
            StringBuilder b = new StringBuilder();
            DateTime now = DateTime.UtcNow;
            foreach (KeyValuePair<string, ushort> kv in names)
            {
                string key = kv.Key + "/" + kv.Value;
                DateTime at;
                if (Seen.TryGetValue(key, out at) && (now - at).TotalSeconds < 60) continue;
                Seen[key] = now;
                IntPtr res;
                if (Native.DnsQuery_W(kv.Key, kv.Value, Native.DNS_QUERY_NO_WIRE_QUERY, IntPtr.Zero, out res, IntPtr.Zero) != 0) continue;
                for (IntPtr r = res; r != IntPtr.Zero; r = Marshal.ReadIntPtr(r))
                {
                    ushort type = (ushort)Marshal.ReadInt16(r, 16);
                    string ip;
                    if (type == 1) ip = new IPAddress((long)(uint)Marshal.ReadInt32(r, 32)).ToString();
                    else if (type == 28) { byte[] a = new byte[16]; Marshal.Copy(IntPtr.Add(r, 32), a, 0, 16); ip = new IPAddress(a).ToString(); }
                    else continue;
                    string had;
                    if (Known.TryGetValue(ip, out had) && had == kv.Key) continue;
                    Known[ip] = kv.Key;
                    b.Append(b.Length > 0 ? "," : "").Append(Json.Str(ip)).Append(':').Append(Json.Str(kv.Key));
                }
                Native.DnsFree(res, 1);
            }
            if (Seen.Count > 5000) Seen.Clear();
            if (Known.Count > 20000) Known.Clear();
            if (b.Length > 0) Program.Emit("{\"type\":\"dns\",\"map\":{" + b + "}}");
        }
    }

    // svchost.exe hosts many Windows services; this tells which ones.
    internal static class Services
    {
        public static string ToJson()
        {
            StringBuilder b = new StringBuilder("{\"type\":\"services\",\"items\":[");
            IntPtr scm = Native.OpenSCManagerW(null, null, 0x0004);
            if (scm == IntPtr.Zero) return b.Append("]}").ToString();
            IntPtr buf = IntPtr.Zero;
            try
            {
                int need, got, resume = 0;
                Native.EnumServicesStatusExW(scm, 0, 0x30, 1, IntPtr.Zero, 0, out need, out got, ref resume, null);
                int size = need + 16384;
                buf = Marshal.AllocHGlobal(size);
                resume = 0;
                if (!Native.EnumServicesStatusExW(scm, 0, 0x30, 1, buf, size, out need, out got, ref resume, null)) return b.Append("]}").ToString();
                int step = Marshal.SizeOf(typeof(Native.ENUM_SERVICE_STATUS_PROCESS));
                for (int i = 0; i < got; i++)
                {
                    Native.ENUM_SERVICE_STATUS_PROCESS s = (Native.ENUM_SERVICE_STATUS_PROCESS)Marshal.PtrToStructure(IntPtr.Add(buf, i * step), typeof(Native.ENUM_SERVICE_STATUS_PROCESS));
                    if (i > 0) b.Append(',');
                    b.Append('[').Append(s.pid).Append(',').Append(Json.Str(Marshal.PtrToStringUni(s.name))).Append(',').Append(Json.Str(Marshal.PtrToStringUni(s.display))).Append(']');
                }
            }
            finally
            {
                if (buf != IntPtr.Zero) Marshal.FreeHGlobal(buf);
                Native.CloseServiceHandle(scm);
            }
            return b.Append("]}").ToString();
        }
    }

    // Large program icons as PNG. Shell calls want an STA thread.
    internal sealed class IconService
    {
        private readonly Queue<string> _q = new Queue<string>();

        public IconService()
        {
            Thread t = new Thread(Work);
            t.SetApartmentState(ApartmentState.STA);
            t.IsBackground = true;
            t.Start();
        }

        public void Request(string path)
        {
            lock (_q) { _q.Enqueue(path); Monitor.Pulse(_q); }
        }

        private void Work()
        {
            while (true)
            {
                string path;
                lock (_q) { while (_q.Count == 0) Monitor.Wait(_q); path = _q.Dequeue(); }
                string png = null;
                try { png = Render(path); }
                catch (Exception e) { Program.EmitError("icon", e); }
                Program.Emit("{\"type\":\"icon\",\"path\":" + Json.Str(path) + ",\"png\":" + Json.Str(png) + "}");
            }
        }

        private static string Render(string path)
        {
            Guid iid = typeof(Native.IShellItemImageFactory).GUID;
            Native.IShellItemImageFactory f;
            if (Native.SHCreateItemFromParsingName(path, IntPtr.Zero, ref iid, out f) != 0) return null;
            Native.SIZE sz = new Native.SIZE();
            sz.cx = sz.cy = 128;
            IntPtr hbm;
            int hr = f.GetImage(sz, 0x4 | 0x1, out hbm); // icon only, bigger is fine
            Marshal.ReleaseComObject(f);
            if (hr != 0) return null;
            try
            {
                Native.BITMAP bm;
                Native.GetObject(hbm, Marshal.SizeOf(typeof(Native.BITMAP)), out bm);
                if (bm.bpp != 32 || bm.bits == IntPtr.Zero) return null;
                using (Bitmap b = new Bitmap(bm.w, bm.h, bm.stride, PixelFormat.Format32bppPArgb, bm.bits))
                using (Bitmap c = new Bitmap(b))
                using (MemoryStream ms = new MemoryStream())
                {
                    c.RotateFlip(RotateFlipType.RotateNoneFlipY); // DIB rows are bottom-up
                    c.Save(ms, ImageFormat.Png);
                    return Convert.ToBase64String(ms.ToArray());
                }
            }
            finally { Native.DeleteObject(hbm); }
        }
    }
}
