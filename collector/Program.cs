using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;
using System.Threading;

namespace PcPulse
{
    // Two modes:
    //   pulse-collector.exe                  -> normal user, JSON lines on stdout, commands on stdin
    //   pulse-collector.exe --exact <pipe>   -> elevated, exact per-app network/disk bytes over a named pipe
    internal static class Program
    {
        private static readonly object OutLock = new object();
        private static Stream _out;

        public static void Emit(string json)
        {
            byte[] b = Encoding.UTF8.GetBytes(json + "\n");
            lock (OutLock)
            {
                try { _out.Write(b, 0, b.Length); _out.Flush(); }
                catch { Environment.Exit(0); } // the app went away
            }
        }

        public static void EmitError(string where, Exception e)
        {
            Emit("{\"type\":\"error\",\"where\":" + Json.Str(where) + ",\"message\":" + Json.Str(e.GetType().Name + ": " + e.Message) + "}");
        }

        private static int Main(string[] args)
        {
            CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
            Thread.CurrentThread.CurrentCulture = CultureInfo.InvariantCulture;

            if (args.Length == 2 && args[0] == "--exact")
                return ExactMode.Run(args[1], delegate(Stream s) { _out = s; });

            _out = Console.OpenStandardOutput();
            int interval = 1000;
            if (args.Length == 2 && args[0] == "--interval") interval = Math.Max(250, int.Parse(args[1]));

            IconService icons = new IconService();
            Thread stdin = new Thread(delegate()
            {
                StreamReader r = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false));
                string line;
                while ((line = r.ReadLine()) != null)
                {
                    if (line.StartsWith("icon\t")) icons.Request(line.Substring(5));
                    else if (line.StartsWith("trace\t")) Trace.Request(line.Substring(6));
                    else if (line == "quit") break;
                }
                Environment.Exit(0);
            });
            stdin.IsBackground = true;
            stdin.Start();

            Route.Start();
            Trace.Start();
            new Sampler().Loop(interval);
            return 0;
        }
    }

    internal static class Json
    {
        public static string Str(string s)
        {
            if (s == null) return "null";
            StringBuilder b = new StringBuilder(s.Length + 8);
            b.Append('"');
            foreach (char c in s)
            {
                if (c == '"' || c == '\\') { b.Append('\\').Append(c); }
                else if (c < 32) b.Append("\\u").Append(((int)c).ToString("x4"));
                else b.Append(c);
            }
            return b.Append('"').ToString();
        }
        public static string Num(double d)
        {
            if (double.IsNaN(d) || double.IsInfinity(d)) return "0";
            return Math.Round(d, 2).ToString("0.##", CultureInfo.InvariantCulture);
        }
    }
}
