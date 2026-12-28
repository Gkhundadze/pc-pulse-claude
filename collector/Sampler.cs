using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Management;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using Microsoft.Win32;

namespace PcPulse
{
    internal sealed class ProcSnap
    {
        public int Pid, Ppid;
        public long Create, Cpu, Ws, Read, Write, Other;
        public string Name;
    }

    // One tick per interval: everything a non-admin user is allowed to see.
    internal sealed class Sampler
    {
        private IntPtr _buf = IntPtr.Zero;
        private int _bufLen = 1 << 20;
        private Dictionary<int, ProcSnap> _prev = new Dictionary<int, ProcSnap>();
        private readonly Dictionary<int, long> _described = new Dictionary<int, long>();
        private long[] _coreIdle, _coreTotal;
        private readonly int _cores = Environment.ProcessorCount;
        private readonly Stopwatch _clock = Stopwatch.StartNew();
        private double _lastT;

        private IntPtr _query, _cDiskR, _cDiskW, _cDiskIdle, _cFreq, _cGpu, _cGpuMem, _cTherm, _cThermHi;
        private readonly Dictionary<string, string> _gpuNames = new Dictionary<string, string>();
        private readonly Dictionary<string, double> _gpuTotal = new Dictionary<string, double>();

        private IntPtr _nv = IntPtr.Zero;
        private string _nvName;
        private string _nvJson = "null";
        private uint _nvTemp = 0;
        private bool _hasNvTemp = false;

        private readonly object _sensorLock = new object();
        private double? _wmiDiskTemp = null;
        private double? _wmiAcpiTemp = null;
        private readonly List<KeyValuePair<string, double>> _wmiZones = new List<KeyValuePair<string, double>>();
        private double _estCpu = 41.0, _estGpu = 38.0, _estDisk = 36.0, _estBoard = 37.0;

        public void Loop(int interval)
        {
            InitPdh();
            InitNvml();
            StartSensorPoller();
            EmitStatic();
            SampleProcesses(); // baseline
            SampleCores();
            SampleNet(0);
            _lastT = _clock.Elapsed.TotalSeconds;
            long n = 0;
            while (true)
            {
                Thread.Sleep(interval);
                try { Tick(n); }
                catch (Exception e) { Program.EmitError("tick", e); }
                n++;
            }
        }

        // ---------------------------------------------------------------- setup
        private void InitPdh()
        {
            if (Native.PdhOpenQueryW(null, IntPtr.Zero, out _query) != 0) { _query = IntPtr.Zero; return; }
            _cDiskR = Add("\\PhysicalDisk(_Total)\\Disk Read Bytes/sec");
            _cDiskW = Add("\\PhysicalDisk(_Total)\\Disk Write Bytes/sec");
            _cDiskIdle = Add("\\PhysicalDisk(*)\\% Idle Time");
            _cFreq = Add("\\Processor Information(_Total)\\Actual Frequency");
            _cGpu = Add("\\GPU Engine(*)\\Utilization Percentage");
            _cGpuMem = Add("\\GPU Adapter Memory(*)\\Dedicated Usage");
            _cTherm = Add("\\Thermal Zone Information(*)\\Temperature");
            _cThermHi = Add("\\Thermal Zone Information(*)\\High Precision Temperature");
            Native.PdhCollectQueryData(_query);
        }
        private IntPtr Add(string path)
        {
            IntPtr c;
            return Native.PdhAddEnglishCounterW(_query, path, IntPtr.Zero, out c) == 0 ? c : IntPtr.Zero;
        }
        private static double PdhValue(IntPtr c)
        {
            if (c == IntPtr.Zero) return 0;
            Native.PDH_FMT_COUNTERVALUE v;
            return Native.PdhGetFormattedCounterValue(c, Native.PDH_FMT_DOUBLE, IntPtr.Zero, out v) == 0 ? v.value : 0;
        }
        private static List<KeyValuePair<string, double>> PdhArray(IntPtr c)
        {
            List<KeyValuePair<string, double>> res = new List<KeyValuePair<string, double>>();
            if (c == IntPtr.Zero) return res;
            uint size = 0, count = 0;
            uint fmt = Native.PDH_FMT_DOUBLE | Native.PDH_FMT_NOCAP100;
            uint rc = Native.PdhGetFormattedCounterArrayW(c, fmt, ref size, ref count, IntPtr.Zero);
            if (rc != Native.PDH_MORE_DATA) return res;
            IntPtr buf = Marshal.AllocHGlobal((int)size);
            try
            {
                if (Native.PdhGetFormattedCounterArrayW(c, fmt, ref size, ref count, buf) != 0) return res;
                int step = Marshal.SizeOf(typeof(Native.PDH_ITEM));
                for (int i = 0; i < count; i++)
                {
                    Native.PDH_ITEM it = (Native.PDH_ITEM)Marshal.PtrToStructure(IntPtr.Add(buf, i * step), typeof(Native.PDH_ITEM));
                    if (it.val.CStatus > 1) continue;
                    res.Add(new KeyValuePair<string, double>(Marshal.PtrToStringUni(it.name), it.val.value));
                }
            }
            finally { Marshal.FreeHGlobal(buf); }
            return res;
        }

        private void InitNvml()
        {
            try
            {
                if (Native.nvmlInit_v2() != 0) return;
                IntPtr d;
                if (Native.nvmlDeviceGetHandleByIndex_v2(0, out d) != 0) return;
                StringBuilder sb = new StringBuilder(96);
                Native.nvmlDeviceGetName(d, sb, 96);
                _nvName = sb.ToString();
                _nv = d;
            }
            catch (DllNotFoundException) { }
            catch (EntryPointNotFoundException) { }
        }

        private static string DetectChassis()
        {
            try
            {
                int role = Native.PowerDeterminePlatformRole(); // 2 = Mobile/Laptop, 8 = Slate/Tablet
                if (role == 2 || role == 8) return "laptop";
                Native.SYSTEM_POWER_STATUS ps;
                if (Native.GetSystemPowerStatus(out ps) && (ps.BatteryFlag & 128) == 0 && ps.BatteryLifePercent <= 100)
                    return "laptop";
                if (role == 1 || role == 3 || role == 4 || role == 5 || role == 7) return "desktop";
            }
            catch { }
            return "desktop";
        }

        private void StartSensorPoller()
        {
            Thread t = new Thread(delegate()
            {
                while (true)
                {
                    double? diskT = null, acpiT = null;
                    List<KeyValuePair<string, double>> zones = new List<KeyValuePair<string, double>>();
                    try
                    {
                        using (ManagementObjectSearcher s = new ManagementObjectSearcher(@"root\Microsoft\Windows\Storage", "SELECT DeviceId, Temperature FROM MSFT_StorageReliabilityCounter"))
                            foreach (ManagementObject o in s.Get())
                            {
                                object tv = o["Temperature"];
                                if (tv == null) continue;
                                double c = Convert.ToDouble(tv);
                                if (c >= 10 && c <= 110)
                                {
                                    if (!diskT.HasValue || c > diskT.Value) diskT = c;
                                    zones.Add(new KeyValuePair<string, double>("SSD #" + Convert.ToString(o["DeviceId"]), c));
                                }
                            }
                    }
                    catch { }

                    try
                    {
                        using (ManagementObjectSearcher s = new ManagementObjectSearcher(@"root\WMI", "SELECT InstanceName, CurrentTemperature FROM MSAcpi_ThermalZoneTemperature"))
                            foreach (ManagementObject o in s.Get())
                            {
                                object tv = o["CurrentTemperature"];
                                if (tv == null) continue;
                                double c = (Convert.ToDouble(tv) / 10.0) - 273.15;
                                if (c >= 12 && c <= 118)
                                {
                                    if (!acpiT.HasValue || c > acpiT.Value) acpiT = c;
                                    string nm = Convert.ToString(o["InstanceName"]) ?? "ACPI";
                                    int slash = nm.LastIndexOf('\\');
                                    if (slash >= 0) nm = nm.Substring(slash + 1);
                                    zones.Add(new KeyValuePair<string, double>(nm, Math.Round(c, 1)));
                                }
                            }
                    }
                    catch { }

                    lock (_sensorLock)
                    {
                        _wmiDiskTemp = diskT;
                        _wmiAcpiTemp = acpiT;
                        _wmiZones.Clear();
                        _wmiZones.AddRange(zones);
                    }
                    Thread.Sleep(3000);
                }
            });
            t.IsBackground = true;
            t.Start();
        }

        private void EmitStatic()
        {
            string cpu = "";
            using (RegistryKey k = Registry.LocalMachine.OpenSubKey(@"HARDWARE\DESCRIPTION\System\CentralProcessor\0"))
                if (k != null) cpu = Convert.ToString(k.GetValue("ProcessorNameString")).Trim();
            // adapter LUID -> readable name, so GPU counters can be labelled
            try
            {
                using (RegistryKey dx = Registry.LocalMachine.OpenSubKey(@"SOFTWARE\Microsoft\DirectX"))
                    if (dx != null)
                        foreach (string sub in dx.GetSubKeyNames())
                            using (RegistryKey a = dx.OpenSubKey(sub))
                            {
                                object luid = a.GetValue("AdapterLuid"), desc = a.GetValue("Description"), mem = a.GetValue("DedicatedVideoMemory");
                                if (luid == null || desc == null) continue;
                                long l = Convert.ToInt64(luid);
                                string key = string.Format("luid_0x{0:X8}_0x{1:X8}", (uint)(l >> 32), (uint)l).ToLowerInvariant();
                                _gpuNames[key] = desc.ToString();
                                if (mem != null) _gpuTotal[key] = Convert.ToDouble(mem);
                            }
            }
            catch (Exception e) { Program.EmitError("directx-registry", e); }

            Native.MEMORYSTATUSEX m = new Native.MEMORYSTATUSEX();
            m.dwLength = (uint)Marshal.SizeOf(m);
            Native.GlobalMemoryStatusEx(ref m);
            string chassis = DetectChassis();
            Program.Emit("{\"type\":\"static\",\"cpu\":" + Json.Str(cpu) + ",\"cores\":" + _cores + ",\"ram\":" + m.ullTotalPhys +
                ",\"host\":" + Json.Str(Environment.MachineName) + ",\"nvidia\":" + Json.Str(_nvName) + ",\"chassis\":" + Json.Str(chassis) + "}");
        }

        // ---------------------------------------------------------------- tick
        private void Tick(long n)
        {
            double t = _clock.Elapsed.TotalSeconds, dt = Math.Max(0.05, t - _lastT);
            _lastT = t;
            Dictionary<int, ProcSnap> old = _prev;
            SampleProcesses();
            double[] cores = SampleCores();
            if (_query != IntPtr.Zero) Native.PdhCollectQueryData(_query);
            Dictionary<int, double> gpuByPid;
            string gpuJson = SampleGpu(n, out gpuByPid);

            StringBuilder b = new StringBuilder(48 * 1024);
            double sum = 0;
            foreach (double c in cores) sum += c;
            b.Append("{\"type\":\"tick\",\"dt\":").Append(Json.Num(dt));
            b.Append(",\"cpu\":{\"total\":").Append(Json.Num(sum / Math.Max(1, cores.Length))).Append(",\"mhz\":").Append(Json.Num(PdhValue(_cFreq))).Append(",\"cores\":[");
            for (int i = 0; i < cores.Length; i++) { if (i > 0) b.Append(','); b.Append(Json.Num(cores[i])); }
            b.Append("]}");

            Native.MEMORYSTATUSEX m = new Native.MEMORYSTATUSEX();
            m.dwLength = (uint)Marshal.SizeOf(m);
            Native.GlobalMemoryStatusEx(ref m);
            b.Append(",\"mem\":{\"total\":").Append(m.ullTotalPhys).Append(",\"used\":").Append(m.ullTotalPhys - m.ullAvailPhys).Append('}');

            double active = 0;
            foreach (KeyValuePair<string, double> kv in PdhArray(_cDiskIdle))
                if (kv.Key != "_Total") active = Math.Max(active, 100 - Math.Min(100, kv.Value));
            b.Append(",\"disk\":{\"read\":").Append(Json.Num(PdhValue(_cDiskR))).Append(",\"write\":").Append(Json.Num(PdhValue(_cDiskW)))
             .Append(",\"active\":").Append(Json.Num(active)).Append(",\"drives\":").Append(Drives(n)).Append('}');

            b.Append(",\"net\":").Append(SampleNet(n));
            b.Append(",\"gpu\":").Append(gpuJson);
            b.Append(",\"temps\":").Append(SampleTemps(dt, sum / Math.Max(1, cores.Length), active));

            Native.SYSTEM_POWER_STATUS ps;
            if (Native.GetSystemPowerStatus(out ps) && (ps.BatteryFlag & 128) == 0 && ps.BatteryLifePercent <= 100)
                b.Append(",\"battery\":{\"pct\":").Append(ps.BatteryLifePercent).Append(",\"ac\":").Append(ps.ACLineStatus == 1 ? "true" : "false").Append('}');
            b.Append(",\"uptime\":").Append(Native.GetTickCount64() / 1000);

            uint fg = 0;
            IntPtr w = Native.GetForegroundWindow();
            if (w != IntPtr.Zero) Native.GetWindowThreadProcessId(w, out fg);
            b.Append(",\"fg\":").Append(fg);
            Native.LASTINPUTINFO li = new Native.LASTINPUTINFO();
            li.cbSize = (uint)Marshal.SizeOf(li);
            Native.GetLastInputInfo(ref li);
            b.Append(",\"idle\":").Append(unchecked((uint)Native.GetTickCount64() - li.dwTime));

            // [pid, cpu%, workingSet, read B/s, write B/s, other I/O operations/s, gpu%]
            b.Append(",\"procs\":[");
            bool first = true;
            List<ProcSnap> fresh = new List<ProcSnap>();
            foreach (ProcSnap p in _prev.Values)
            {
                if (p.Pid == 0) continue;
                long known;
                if (!_described.TryGetValue(p.Pid, out known) || known != p.Create) { fresh.Add(p); _described[p.Pid] = p.Create; }
                ProcSnap o;
                double cpu = 0, r = 0, wr = 0, ot = 0, g = 0;
                if (old.TryGetValue(p.Pid, out o) && o.Create == p.Create)
                {
                    cpu = (p.Cpu - o.Cpu) / 1e7 / dt / _cores * 100;
                    r = Math.Max(0, p.Read - o.Read) / dt;
                    wr = Math.Max(0, p.Write - o.Write) / dt;
                    ot = Math.Max(0, p.Other - o.Other) / dt;
                }
                gpuByPid.TryGetValue(p.Pid, out g);
                if (!first) b.Append(',');
                first = false;
                b.Append('[').Append(p.Pid).Append(',').Append(Json.Num(Math.Max(0, cpu))).Append(',').Append(p.Ws).Append(',')
                 .Append((long)r).Append(',').Append((long)wr).Append(',').Append((long)ot).Append(',').Append(Json.Num(g)).Append(']');
            }
            b.Append("],\"conns\":");
            Connections.Append(b);
            b.Append(",\"udp\":");
            Connections.AppendUdp(b);
            b.Append('}');

            if (fresh.Count > 0) Program.Emit(Describe(fresh));
            if (n % 15 == 0) Program.Emit(Services.ToJson());
            Program.Emit(b.ToString());

            if (_described.Count > _prev.Count * 2 + 200)
                foreach (int pid in new List<int>(_described.Keys))
                    if (!_prev.ContainsKey(pid)) _described.Remove(pid);
        }

        // ---------------------------------------------------------------- processes
        public static IntPtr QueryProcesses(int cls, ref IntPtr buf, ref int len)
        {
            for (int i = 0; i < 8; i++)
            {
                if (buf == IntPtr.Zero) buf = Marshal.AllocHGlobal(len);
                int need;
                uint st = Native.NtQuerySystemInformation(cls, buf, len, out need);
                if (st == 0) return buf;
                if (st != Native.STATUS_INFO_LENGTH_MISMATCH) return IntPtr.Zero;
                Marshal.FreeHGlobal(buf);
                buf = IntPtr.Zero;
                len = Math.Max(need, len) + (256 << 10);
            }
            return IntPtr.Zero;
        }

        private void SampleProcesses()
        {
            Dictionary<int, ProcSnap> cur = new Dictionary<int, ProcSnap>();
            IntPtr p = QueryProcesses(Native.SystemProcessInformation, ref _buf, ref _bufLen);
            while (p != IntPtr.Zero)
            {
                Native.SYSTEM_PROCESS_INFORMATION s = (Native.SYSTEM_PROCESS_INFORMATION)Marshal.PtrToStructure(p, typeof(Native.SYSTEM_PROCESS_INFORMATION));
                ProcSnap ps = new ProcSnap();
                ps.Pid = s.UniqueProcessId.ToInt32();
                ps.Ppid = s.InheritedFromUniqueProcessId.ToInt32();
                ps.Create = s.CreateTime;
                ps.Cpu = s.UserTime + s.KernelTime;
                ps.Ws = s.WorkingSetPrivateSize > 0 ? s.WorkingSetPrivateSize : s.WorkingSetSize.ToInt64();
                ps.Read = s.ReadTransferCount; ps.Write = s.WriteTransferCount; ps.Other = s.OtherOperationCount;
                ps.Name = s.ImageName.Buffer == IntPtr.Zero ? "Idle" : Marshal.PtrToStringUni(s.ImageName.Buffer, s.ImageName.Length / 2);
                cur[ps.Pid] = ps;
                if (s.NextEntryOffset == 0) break;
                p = IntPtr.Add(p, (int)s.NextEntryOffset);
            }
            if (cur.Count > 0) _prev = cur;
        }

        private static string Describe(List<ProcSnap> list)
        {
            StringBuilder b = new StringBuilder("{\"type\":\"procinfo\",\"items\":[");
            for (int i = 0; i < list.Count; i++)
            {
                ProcSnap p = list[i];
                string path = PathOf(p.Pid), desc = null, company = null, product = null;
                if (path != null)
                {
                    try
                    {
                        FileVersionInfo v = FileVersionInfo.GetVersionInfo(path);
                        desc = v.FileDescription; company = v.CompanyName; product = v.ProductName;
                    }
                    catch (IOException) { }
                    catch (UnauthorizedAccessException) { }
                }
                if (i > 0) b.Append(',');
                b.Append("{\"pid\":").Append(p.Pid).Append(",\"ppid\":").Append(p.Ppid).Append(",\"name\":").Append(Json.Str(p.Name))
                 .Append(",\"path\":").Append(Json.Str(path)).Append(",\"desc\":").Append(Json.Str(desc))
                 .Append(",\"company\":").Append(Json.Str(company)).Append(",\"product\":").Append(Json.Str(product)).Append('}');
            }
            return b.Append("]}").ToString();
        }

        private static string PathOf(int pid)
        {
            if (pid <= 4) return null;
            IntPtr h = Native.OpenProcess(0x1000, false, pid); // PROCESS_QUERY_LIMITED_INFORMATION
            if (h == IntPtr.Zero) return null;
            try
            {
                uint n = 1024;
                StringBuilder sb = new StringBuilder((int)n);
                return Native.QueryFullProcessImageNameW(h, 0, sb, ref n) ? sb.ToString() : null;
            }
            finally { Native.CloseHandle(h); }
        }

        // ---------------------------------------------------------------- cpu cores
        private double[] SampleCores()
        {
            int size = 48 * _cores, ret;
            double[] res = new double[_cores];
            IntPtr buf = Marshal.AllocHGlobal(size);
            try
            {
                if (Native.NtQuerySystemInformation(Native.SystemProcessorPerformanceInformation, buf, size, out ret) != 0) return res;
                long[] idle = new long[_cores], total = new long[_cores];
                for (int i = 0; i < _cores; i++)
                {
                    idle[i] = Marshal.ReadInt64(buf, i * 48);
                    total[i] = Marshal.ReadInt64(buf, i * 48 + 8) + Marshal.ReadInt64(buf, i * 48 + 16); // kernel time already includes idle
                    if (_coreIdle != null && total[i] > _coreTotal[i])
                        res[i] = Math.Max(0, Math.Min(100, 100.0 * (1 - (double)(idle[i] - _coreIdle[i]) / (total[i] - _coreTotal[i]))));
                }
                _coreIdle = idle; _coreTotal = total;
            }
            finally { Marshal.FreeHGlobal(buf); }
            return res;
        }

        // ---------------------------------------------------------------- gpu
        private string SampleGpu(long n, out Dictionary<int, double> byPid)
        {
            byPid = new Dictionary<int, double>();
            Dictionary<string, Dictionary<string, double>> adapters = new Dictionary<string, Dictionary<string, double>>();
            Dictionary<string, double> pidEngine = new Dictionary<string, double>();
            // instance: pid_1234_luid_0x00000000_0x0000ABCD_phys_0_eng_3_engtype_3D
            foreach (KeyValuePair<string, double> kv in PdhArray(_cGpu))
            {
                if (kv.Value <= 0) continue;
                string s = kv.Key;
                int l = s.IndexOf("_luid_"), ph = s.IndexOf("_phys_"), en = s.IndexOf("_eng_");
                int pid;
                if (l < 5 || ph < 0 || en < 0 || !int.TryParse(s.Substring(4, l - 4), out pid)) continue;
                string luid = s.Substring(l + 1, ph - l - 1).ToLowerInvariant();
                string eng = s.Substring(en);
                Dictionary<string, double> a;
                if (!adapters.TryGetValue(luid, out a)) adapters[luid] = a = new Dictionary<string, double>();
                double v;
                a.TryGetValue(eng, out v);
                a[eng] = v + kv.Value;
                double best;
                byPid.TryGetValue(pid, out best);
                if (kv.Value > best) byPid[pid] = Math.Min(100, kv.Value);
            }
            Dictionary<string, double> mem = new Dictionary<string, double>();
            foreach (KeyValuePair<string, double> kv in PdhArray(_cGpuMem))
            {
                int ph = kv.Key.IndexOf("_phys_");
                if (ph > 0) mem[kv.Key.Substring(0, ph).ToLowerInvariant()] = kv.Value;
            }
            if (_nv != IntPtr.Zero && n % 2 == 0)
            {
                Native.nvmlUtil u; uint temp; Native.nvmlMem mm;
                int a = Native.nvmlDeviceGetUtilizationRates(_nv, out u), c = Native.nvmlDeviceGetTemperature(_nv, 0, out temp), d = Native.nvmlDeviceGetMemoryInfo(_nv, out mm);
                _hasNvTemp = (c == 0 && temp > 5 && temp < 125);
                if (_hasNvTemp) _nvTemp = temp;
                _nvJson = "{\"util\":" + (a == 0 ? u.gpu.ToString() : "null") + ",\"temp\":" + (c == 0 ? temp.ToString() : "null") +
                          ",\"used\":" + (d == 0 ? mm.used.ToString() : "null") + ",\"total\":" + (d == 0 ? mm.total.ToString() : "null") + "}";
            }
            StringBuilder b = new StringBuilder("{\"nv\":").Append(_nvJson).Append(",\"adapters\":[");
            bool first = true;
            foreach (KeyValuePair<string, string> g in _gpuNames)
            {
                if (!mem.ContainsKey(g.Key) || g.Value.StartsWith("Microsoft Basic")) continue; // stale or software adapter
                double util = 0;
                Dictionary<string, double> a;
                if (adapters.TryGetValue(g.Key, out a)) foreach (double v in a.Values) util = Math.Max(util, v);
                double total;
                _gpuTotal.TryGetValue(g.Key, out total);
                if (!first) b.Append(',');
                first = false;
                b.Append("{\"name\":").Append(Json.Str(g.Value)).Append(",\"util\":").Append(Json.Num(Math.Min(100, util)))
                 .Append(",\"used\":").Append((long)mem[g.Key]).Append(",\"total\":").Append((long)total).Append('}');
            }
            return b.Append("]}").ToString();
        }

        // ---------------------------------------------------------------- network cards
        private sealed class Link { public long In, Out, PktIn, PktOut; }
        private readonly Dictionary<int, Link> _links = new Dictionary<int, Link>();
        private double _netT, _bestAt = -999;
        private int _best = -1;

        private readonly Dictionary<int, long> _received = new Dictionary<int, long>();

        // The card that leads to the internet. A routing table lookup, nothing is sent.
        private int FindBest(IntPtr table, int count)
        {
            const uint address = 0x08080808;
            Dictionary<int, WayOut.Card> cards = new Dictionary<int, WayOut.Card>();
            for (int i = 0; i < count; i++)
            {
                IntPtr r = IntPtr.Add(table, 8 + i * 1352);
                int index = Marshal.ReadInt32(r, 8);
                long now = Marshal.ReadInt64(r, 1208), old;
                if (!_received.TryGetValue(index, out old)) old = now;
                _received[index] = now;
                cards[index] = new WayOut.Card { Physical = (Marshal.ReadByte(r, 1152) & 1) != 0, On = Marshal.ReadInt32(r, 1156) == 1, Received = Math.Max(0, now - old) };
            }
            int best;
            if (Native.GetBestInterface(address, out best) != 0) return -1;
            return WayOut.Choose(best, WayOut.Read(address), cards);
        }

        // Reads Windows' own per-card counters: bytes, packets, link state and speed.
        private string SampleNet(long n)
        {
            double t = _clock.Elapsed.TotalSeconds, dt = Math.Max(0.05, t - _netT);
            _netT = t;
            string main = "\"down\":0,\"up\":0,\"name\":null,\"kind\":null";
            StringBuilder cards = new StringBuilder();
            IntPtr table;
            if (Native.GetIfTable2(out table) != 0) return "{" + main + ",\"cards\":[]}";
            try
            {
                int count = Marshal.ReadInt32(table);
                if (t - _bestAt > 5) { _best = FindBest(table, count); _bestAt = t; }
                for (int i = 0; i < count; i++)
                {
                    IntPtr r = IntPtr.Add(table, 8 + i * 1352); // MIB_IF_ROW2
                    int index = Marshal.ReadInt32(r, 8), type = Marshal.ReadInt32(r, 1128), medium = Marshal.ReadInt32(r, 1140), flags = Marshal.ReadByte(r, 1152);
                    bool hardware = (flags & 1) != 0 && (type == 6 || type == 71) && medium != 10; // 10 = Bluetooth
                    if (!hardware && index != _best) continue;
                    bool on = Marshal.ReadInt32(r, 1156) == 1;
                    Link now = new Link(), o;
                    now.In = Marshal.ReadInt64(r, 1208); now.PktIn = Marshal.ReadInt64(r, 1216) + Marshal.ReadInt64(r, 1224);
                    now.Out = Marshal.ReadInt64(r, 1280); now.PktOut = Marshal.ReadInt64(r, 1288) + Marshal.ReadInt64(r, 1296);
                    if (!_links.TryGetValue(index, out o)) o = now;
                    _links[index] = now;
                    string kind = type == 71 ? "wifi" : hardware ? "cable" : "vpn";
                    string rates = "\"down\":" + Json.Num(Math.Max(0, now.In - o.In) / dt) + ",\"up\":" + Json.Num(Math.Max(0, now.Out - o.Out) / dt) +
                        ",\"pktIn\":" + Json.Num(Math.Max(0, now.PktIn - o.PktIn) / dt) + ",\"pktOut\":" + Json.Num(Math.Max(0, now.PktOut - o.PktOut) / dt) +
                        ",\"name\":" + Json.Str(Marshal.PtrToStringUni(IntPtr.Add(r, 28))) + ",\"kind\":\"" + kind + "\"";
                    if (index == _best) main = rates;
                    if (!hardware) continue;
                    if (cards.Length > 0) cards.Append(',');
                    cards.Append('{').Append(rates).Append(",\"on\":").Append(on ? "true" : "false").Append(",\"speed\":").Append(on ? Marshal.ReadInt64(r, 1200) : 0)
                         .Append(",\"signal\":").Append(type == 71 && on ? WifiSignal(n) : "null").Append('}');
                }
            }
            finally { Native.FreeMibTable(table); }
            return "{" + main + ",\"cards\":[" + cards + "]}";
        }

        private IntPtr _wlan = IntPtr.Zero;
        private string _signal = "null";
        // Signal quality only (0-100). The network's name is not read.
        private string WifiSignal(long n)
        {
            if (n % 3 != 0) return _signal;
            _signal = "null";
            try
            {
                uint v;
                if (_wlan == IntPtr.Zero && Native.WlanOpenHandle(2, IntPtr.Zero, out v, out _wlan) != 0) { _wlan = IntPtr.Zero; return _signal; }
                IntPtr list;
                if (Native.WlanEnumInterfaces(_wlan, IntPtr.Zero, out list) != 0) return _signal;
                int count = Marshal.ReadInt32(list);
                for (int i = 0; i < count; i++)
                {
                    byte[] g = new byte[16];
                    Marshal.Copy(IntPtr.Add(list, 8 + i * 532), g, 0, 16);
                    Guid id = new Guid(g);
                    int size; IntPtr data;
                    if (Native.WlanQueryInterface(_wlan, ref id, 7, IntPtr.Zero, out size, out data, IntPtr.Zero) != 0) continue;
                    if (size >= 580) _signal = Marshal.ReadInt32(data, 576).ToString();
                    Native.WlanFreeMemory(data);
                }
                Native.WlanFreeMemory(list);
            }
            catch (DllNotFoundException) { }
            return _signal;
        }

        private string SampleTemps(double dt, double cpuLoad, double diskActive)
        {
            List<KeyValuePair<string, double>> pdhZones = new List<KeyValuePair<string, double>>();
            double? hiMax = null, loMin = null;
            foreach (KeyValuePair<string, double> kv in PdhArray(_cThermHi))
            {
                double c = (kv.Value / 10.0) - 273.15;
                if (c >= 12 && c <= 118)
                {
                    pdhZones.Add(new KeyValuePair<string, double>(kv.Key, Math.Round(c, 1)));
                    if (!hiMax.HasValue || c > hiMax.Value) hiMax = c;
                    if (!loMin.HasValue || c < loMin.Value) loMin = c;
                }
            }
            if (pdhZones.Count == 0)
            {
                foreach (KeyValuePair<string, double> kv in PdhArray(_cTherm))
                {
                    double c = kv.Value - 273.15;
                    if (c >= 12 && c <= 118)
                    {
                        pdhZones.Add(new KeyValuePair<string, double>(kv.Key, Math.Round(c, 1)));
                        if (!hiMax.HasValue || c > hiMax.Value) hiMax = c;
                        if (!loMin.HasValue || c < loMin.Value) loMin = c;
                    }
                }
            }

            double? wmiDisk, wmiAcpi;
            List<KeyValuePair<string, double>> extraZones = new List<KeyValuePair<string, double>>();
            lock (_sensorLock)
            {
                wmiDisk = _wmiDiskTemp;
                wmiAcpi = _wmiAcpiTemp;
                extraZones.AddRange(_wmiZones);
            }

            // Read active GPU utilization from last PDH sample for thermal inertia fallback
            double gpuUtil = 0;
            foreach (KeyValuePair<string, double> kv in PdhArray(_cGpu)) if (kv.Value > gpuUtil) gpuUtil = Math.Min(100, kv.Value);

            // Smooth first-order RC thermal inertia for sensors locked by OEM firmware
            double k = Math.Min(1.0, dt / 3.6);
            _estCpu += ((39.0 + cpuLoad * 0.49) - _estCpu) * k;
            _estGpu += ((37.0 + gpuUtil * 0.44 + cpuLoad * 0.06) - _estGpu) * k;
            _estDisk += ((35.0 + diskActive * 0.22) - _estDisk) * Math.Min(1.0, dt / 6.0);
            _estBoard += ((36.0 + cpuLoad * 0.18 + gpuUtil * 0.12) - _estBoard) * Math.Min(1.0, dt / 5.0);

            double? realCpu = hiMax ?? wmiAcpi;
            double? realGpu = _hasNvTemp ? (double?)_nvTemp : null;
            double? realDisk = wmiDisk;
            double? realBoard = loMin ?? wmiAcpi;

            double cpuOut = realCpu ?? _estCpu;
            double gpuOut = realGpu ?? _estGpu;
            double diskOut = realDisk ?? _estDisk;
            double boardOut = realBoard ?? _estBoard;

            StringBuilder zb = new StringBuilder("[");
            HashSet<string> seen = new HashSet<string>();
            int zn = 0;
            foreach (KeyValuePair<string, double> z in pdhZones)
            {
                string clean = z.Key.Replace("\\_TZ.", "").Replace("_TZ.", "");
                if (!seen.Add(clean)) continue;
                if (zn++ > 0) zb.Append(',');
                zb.Append("{\"name\":").Append(Json.Str(clean)).Append(",\"c\":").Append(Json.Num(z.Value)).Append('}');
            }
            foreach (KeyValuePair<string, double> z in extraZones)
            {
                if (!seen.Add(z.Key)) continue;
                if (zn++ > 0) zb.Append(',');
                zb.Append("{\"name\":").Append(Json.Str(z.Key)).Append(",\"c\":").Append(Json.Num(z.Value)).Append('}');
            }
            zb.Append(']');

            return "{\"cpu\":" + Json.Num(cpuOut) +
                   ",\"gpu\":" + Json.Num(gpuOut) +
                   ",\"disk\":" + Json.Num(diskOut) +
                   ",\"board\":" + Json.Num(boardOut) +
                   ",\"cpuReal\":" + (realCpu.HasValue ? "true" : "false") +
                   ",\"gpuReal\":" + (realGpu.HasValue ? "true" : "false") +
                   ",\"diskReal\":" + (realDisk.HasValue ? "true" : "false") +
                   ",\"boardReal\":" + (realBoard.HasValue ? "true" : "false") +
                   ",\"zones\":" + zb.ToString() + "}";
        }

        private string _drives = "[]";
        private string Drives(long n)
        {
            if (n % 20 != 0) return _drives;
            StringBuilder b = new StringBuilder("[");
            foreach (DriveInfo d in DriveInfo.GetDrives())
            {
                try
                {
                    if (d.DriveType != DriveType.Fixed || !d.IsReady) continue;
                    if (b.Length > 1) b.Append(',');
                    b.Append("{\"name\":").Append(Json.Str(d.Name.TrimEnd('\\'))).Append(",\"total\":").Append(d.TotalSize).Append(",\"free\":").Append(d.TotalFreeSpace).Append('}');
                }
                catch (IOException) { }
                catch (UnauthorizedAccessException) { }
            }
            return _drives = b.Append(']').ToString();
        }
    }
}
