using System;
using System.Runtime.InteropServices;
using System.Text;

namespace PcPulse
{
    // Win32 / NT declarations. Everything here is read-only access to system counters.
    internal static class Native
    {
        // ---------- processes ----------
        public const int SystemProcessInformation = 5;
        public const int SystemProcessorPerformanceInformation = 8;
        public const int SystemFullProcessInformation = 148; // needs elevation, adds real disk counters
        public const uint STATUS_INFO_LENGTH_MISMATCH = 0xC0000004;

        [DllImport("ntdll.dll")]
        public static extern uint NtQuerySystemInformation(int cls, IntPtr buf, int len, out int retLen);

        [StructLayout(LayoutKind.Sequential)]
        public struct UNICODE_STRING { public ushort Length; public ushort MaximumLength; public IntPtr Buffer; }

        [StructLayout(LayoutKind.Sequential)]
        public struct SYSTEM_PROCESS_INFORMATION
        {
            public uint NextEntryOffset;
            public uint NumberOfThreads;
            public long WorkingSetPrivateSize;
            public uint HardFaultCount;
            public uint NumberOfThreadsHighWatermark;
            public ulong CycleTime;
            public long CreateTime;
            public long UserTime;
            public long KernelTime;
            public UNICODE_STRING ImageName;
            public int BasePriority;
            public IntPtr UniqueProcessId;
            public IntPtr InheritedFromUniqueProcessId;
            public uint HandleCount;
            public uint SessionId;
            public IntPtr UniqueProcessKey;
            public IntPtr PeakVirtualSize;
            public IntPtr VirtualSize;
            public uint PageFaultCount;
            public IntPtr PeakWorkingSetSize;
            public IntPtr WorkingSetSize;
            public IntPtr QuotaPeakPagedPoolUsage;
            public IntPtr QuotaPagedPoolUsage;
            public IntPtr QuotaPeakNonPagedPoolUsage;
            public IntPtr QuotaNonPagedPoolUsage;
            public IntPtr PagefileUsage;
            public IntPtr PeakPagefileUsage;
            public IntPtr PrivatePageCount;
            public long ReadOperationCount;
            public long WriteOperationCount;
            public long OtherOperationCount;
            public long ReadTransferCount;
            public long WriteTransferCount;
            public long OtherTransferCount;
        }

        [DllImport("kernel32.dll", SetLastError = true)]
        public static extern IntPtr OpenProcess(uint access, bool inherit, int pid);
        [DllImport("kernel32.dll")]
        public static extern bool CloseHandle(IntPtr h);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        public static extern bool QueryFullProcessImageNameW(IntPtr h, uint flags, StringBuilder name, ref uint size);

        // ---------- memory / power ----------
        [StructLayout(LayoutKind.Sequential)]
        public struct MEMORYSTATUSEX
        {
            public uint dwLength; public uint dwMemoryLoad;
            public ulong ullTotalPhys, ullAvailPhys, ullTotalPageFile, ullAvailPageFile, ullTotalVirtual, ullAvailVirtual, ullAvailExtendedVirtual;
        }
        [DllImport("kernel32.dll")]
        public static extern bool GlobalMemoryStatusEx(ref MEMORYSTATUSEX m);

        [StructLayout(LayoutKind.Sequential)]
        public struct SYSTEM_POWER_STATUS
        {
            public byte ACLineStatus, BatteryFlag, BatteryLifePercent, SystemStatusFlag;
            public int BatteryLifeTime, BatteryFullLifeTime;
        }
        [DllImport("kernel32.dll")]
        public static extern bool GetSystemPowerStatus(out SYSTEM_POWER_STATUS s);
        [DllImport("powrprof.dll")]
        public static extern int PowerDeterminePlatformRole();
        [DllImport("kernel32.dll")]
        public static extern ulong GetTickCount64();

        // ---------- foreground window ----------
        [DllImport("user32.dll")]
        public static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")]
        public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);

        // Time of the last keyboard or mouse input. Only the moment, never what was pressed.
        [StructLayout(LayoutKind.Sequential)]
        public struct LASTINPUTINFO { public uint cbSize, dwTime; }
        [DllImport("user32.dll")]
        public static extern bool GetLastInputInfo(ref LASTINPUTINFO i);

        // ---------- TCP / UDP tables ----------
        public const int TCP_TABLE_OWNER_PID_ALL = 5;
        public const int UDP_TABLE_OWNER_PID = 1;
        [DllImport("iphlpapi.dll")]
        public static extern uint GetExtendedTcpTable(IntPtr table, ref int size, bool sort, int af, int cls, uint reserved);
        [DllImport("iphlpapi.dll")]
        public static extern uint GetExtendedUdpTable(IntPtr table, ref int size, bool sort, int af, int cls, uint reserved);

        [DllImport("iphlpapi.dll")]
        public static extern int GetBestInterface(uint destAddr, out int ifIndex);
        [DllImport("iphlpapi.dll")]
        public static extern int GetIpForwardTable(byte[] table, ref int size, bool sort);
        [DllImport("iphlpapi.dll")]
        public static extern int GetIfTable2(out IntPtr table);
        [DllImport("iphlpapi.dll")]
        public static extern void FreeMibTable(IntPtr table);

        // ---------- Wi-Fi signal strength ----------
        [DllImport("wlanapi.dll")]
        public static extern int WlanOpenHandle(uint version, IntPtr reserved, out uint negotiated, out IntPtr handle);
        [DllImport("wlanapi.dll")]
        public static extern int WlanEnumInterfaces(IntPtr handle, IntPtr reserved, out IntPtr list);
        [DllImport("wlanapi.dll")]
        public static extern int WlanQueryInterface(IntPtr handle, ref Guid iface, int op, IntPtr reserved, out int size, out IntPtr data, IntPtr type);
        [DllImport("wlanapi.dll")]
        public static extern void WlanFreeMemory(IntPtr p);

        // ---------- DNS client cache (local only, never hits the wire) ----------
        [DllImport("dnsapi.dll", EntryPoint = "DnsGetCacheDataTable")]
        public static extern bool DnsGetCacheDataTable(out IntPtr table);
        [DllImport("dnsapi.dll", CharSet = CharSet.Unicode)]
        public static extern int DnsQuery_W(string name, ushort type, uint options, IntPtr extra, out IntPtr results, IntPtr reserved);
        [DllImport("dnsapi.dll")]
        public static extern void DnsFree(IntPtr p, int freeType);
        public const uint DNS_QUERY_NO_WIRE_QUERY = 0x10;

        // ---------- PDH ----------
        [DllImport("pdh.dll", CharSet = CharSet.Unicode)]
        public static extern uint PdhOpenQueryW(string src, IntPtr user, out IntPtr query);
        [DllImport("pdh.dll", CharSet = CharSet.Unicode)]
        public static extern uint PdhAddEnglishCounterW(IntPtr query, string path, IntPtr user, out IntPtr counter);
        [DllImport("pdh.dll")]
        public static extern uint PdhCollectQueryData(IntPtr query);
        [DllImport("pdh.dll", CharSet = CharSet.Unicode)]
        public static extern uint PdhGetFormattedCounterArrayW(IntPtr counter, uint fmt, ref uint size, ref uint count, IntPtr buf);
        [DllImport("pdh.dll")]
        public static extern uint PdhGetFormattedCounterValue(IntPtr counter, uint fmt, IntPtr type, out PDH_FMT_COUNTERVALUE val);
        public const uint PDH_FMT_DOUBLE = 0x200;
        public const uint PDH_FMT_NOCAP100 = 0x8000;
        public const uint PDH_MORE_DATA = 0x800007D2;

        [StructLayout(LayoutKind.Sequential)]
        public struct PDH_FMT_COUNTERVALUE { public uint CStatus; public uint pad; public double value; }
        [StructLayout(LayoutKind.Sequential)]
        public struct PDH_ITEM { public IntPtr name; public PDH_FMT_COUNTERVALUE val; }

        // ---------- services ----------
        [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        public static extern IntPtr OpenSCManagerW(string machine, string db, uint access);
        [DllImport("advapi32.dll")]
        public static extern bool CloseServiceHandle(IntPtr h);
        [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        public static extern bool EnumServicesStatusExW(IntPtr scm, int level, uint type, uint state, IntPtr buf, int size,
            out int needed, out int returned, ref int resume, string group);
        [StructLayout(LayoutKind.Sequential)]
        public struct ENUM_SERVICE_STATUS_PROCESS
        {
            public IntPtr name, display;
            public uint type, state, accepted, exit, specExit, checkpoint, waitHint, pid, flags;
        }

        // ---------- shell icons ----------
        [ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        public interface IShellItemImageFactory
        {
            [PreserveSig]
            int GetImage(SIZE size, int flags, out IntPtr hbm);
        }
        [StructLayout(LayoutKind.Sequential)]
        public struct SIZE { public int cx, cy; }
        [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = true)]
        public static extern int SHCreateItemFromParsingName(string path, IntPtr bc, ref Guid riid,
            [MarshalAs(UnmanagedType.Interface)] out IShellItemImageFactory item);
        [DllImport("gdi32.dll")]
        public static extern bool DeleteObject(IntPtr h);
        [StructLayout(LayoutKind.Sequential)]
        public struct BITMAP { public int type, w, h, stride; public ushort planes, bpp; public IntPtr bits; }
        [DllImport("gdi32.dll")]
        public static extern int GetObject(IntPtr h, int size, out BITMAP bmp);

        // ---------- NVML (NVIDIA, optional) ----------
        [StructLayout(LayoutKind.Sequential)]
        public struct nvmlUtil { public uint gpu, mem; }
        [StructLayout(LayoutKind.Sequential)]
        public struct nvmlMem { public ulong total, free, used; }
        [DllImport("nvml.dll")] public static extern int nvmlInit_v2();
        [DllImport("nvml.dll")] public static extern int nvmlDeviceGetHandleByIndex_v2(uint i, out IntPtr dev);
        [DllImport("nvml.dll", CharSet = CharSet.Ansi)] public static extern int nvmlDeviceGetName(IntPtr dev, StringBuilder name, uint len);
        [DllImport("nvml.dll")] public static extern int nvmlDeviceGetUtilizationRates(IntPtr dev, out nvmlUtil u);
        [DllImport("nvml.dll")] public static extern int nvmlDeviceGetTemperature(IntPtr dev, int sensor, out uint t);
        [DllImport("nvml.dll")] public static extern int nvmlDeviceGetMemoryInfo(IntPtr dev, out nvmlMem m);

        // ---------- ETW ----------
        [StructLayout(LayoutKind.Sequential)]
        public struct WNODE_HEADER
        {
            public uint BufferSize; public uint ProviderId; public ulong HistoricalContext; public long TimeStamp;
            public Guid Guid; public uint ClientContext; public uint Flags;
        }
        [StructLayout(LayoutKind.Sequential)]
        public struct EVENT_TRACE_PROPERTIES
        {
            public WNODE_HEADER Wnode;
            public uint BufferSize, MinimumBuffers, MaximumBuffers, MaximumFileSize, LogFileMode, FlushTimer, EnableFlags;
            public int AgeLimit;
            public uint NumberOfBuffers, FreeBuffers, EventsLost, BuffersWritten, LogBuffersLost, RealTimeBuffersLost;
            public IntPtr LoggerThreadId;
            public uint LogFileNameOffset, LoggerNameOffset;
        }
        [StructLayout(LayoutKind.Sequential)]
        public struct EVENT_DESCRIPTOR
        {
            public ushort Id; public byte Version, Channel, Level, Opcode; public ushort Task; public ulong Keyword;
        }
        [StructLayout(LayoutKind.Sequential)]
        public struct EVENT_HEADER
        {
            public ushort Size, HeaderType, Flags, EventProperty;
            public uint ThreadId, ProcessId;
            public long TimeStamp;
            public Guid ProviderId;
            public EVENT_DESCRIPTOR EventDescriptor;
            public ulong ProcessorTime;
            public Guid ActivityId;
        }
        [StructLayout(LayoutKind.Sequential)]
        public struct EVENT_RECORD
        {
            public EVENT_HEADER EventHeader;
            public uint BufferContext;
            public ushort ExtendedDataCount, UserDataLength;
            public IntPtr ExtendedData, UserData, UserContext;
        }
        [UnmanagedFunctionPointer(CallingConvention.Winapi)]
        public delegate void EventRecordCallback(IntPtr rec);

        // EVENT_TRACE_LOGFILEW is 448 bytes on x64. Only a handful of fields matter,
        // so it is handled as a raw block with known offsets.
        public const int LOGFILE_SIZE = 448;
        public const int LOGFILE_OFF_LOGGERNAME = 8;
        public const int LOGFILE_OFF_MODE = 28;
        public const int LOGFILE_OFF_CALLBACK = 424;

        [DllImport("advapi32.dll", CharSet = CharSet.Unicode)]
        public static extern uint StartTraceW(out ulong handle, string name, IntPtr props);
        [DllImport("advapi32.dll", CharSet = CharSet.Unicode)]
        public static extern uint ControlTraceW(ulong handle, string name, IntPtr props, uint code);
        [DllImport("advapi32.dll")]
        public static extern uint EnableTraceEx2(ulong handle, ref Guid provider, uint code, byte level, ulong any, ulong all, uint timeout, IntPtr p);
        [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        public static extern ulong OpenTraceW(IntPtr logfile);
        [DllImport("advapi32.dll")]
        public static extern uint ProcessTrace(ulong[] handles, uint count, IntPtr start, IntPtr end);
        [DllImport("advapi32.dll")]
        public static extern uint CloseTrace(ulong handle);
    }
}
