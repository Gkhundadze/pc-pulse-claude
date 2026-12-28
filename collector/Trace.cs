using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Net;
using System.Net.NetworkInformation;
using System.Text;
using System.Threading;

namespace PcPulse
{
    // Which machines does the data pass on its way to a server? Packets with a short life are sent towards a server the
    // computer is already connected to; every router on the way answers when a packet's life ends there. The packets are
    // empty, one server is asked at a time, and the app remembers the answer for half an hour.
    internal static class Trace
    {
        private const int MaxSteps = 22, Batch = 4, Rounds = 1, Timeout = 850, Rest = 3200;
        private static readonly Queue<string> Wanted = new Queue<string>();

        public static void Request(string ip)
        {
            IPAddress a;
            if (!IPAddress.TryParse(ip, out a)) return;
            lock (Wanted) { if (Wanted.Count < 64) Wanted.Enqueue(ip); Monitor.Pulse(Wanted); }
        }

        public static void Start()
        {
            Thread t = new Thread(delegate()
            {
                while (true)
                {
                    string ip;
                    lock (Wanted) { while (Wanted.Count == 0) Monitor.Wait(Wanted); ip = Wanted.Dequeue(); }
                    try { Run(ip); }
                    catch (Exception e) { Program.EmitError("trace", e); Program.Emit("{\"type\":\"trace\",\"ip\":" + Json.Str(ip) + ",\"hops\":[],\"end\":null}"); }
                    Thread.Sleep(Rest);
                }
            });
            t.IsBackground = true;
            t.Start();
        }

        private static void Run(string ip)
        {
            IPAddress target = IPAddress.Parse(ip);
            IPAddress[] who = new IPAddress[MaxSteps + 1];
            double[] best = new double[MaxSteps + 1];
            int end = 0, silent = 0;
            for (int from = 1; from <= MaxSteps && end == 0 && silent < 9; from += Batch)
            {
                for (int round = 0; round < Rounds; round++)
                {
                    int last = end > 0 ? end : Math.Min(MaxSteps, from + Batch - 1);
                    Step(target, from, last, who, best, ref end);
                }
                for (int i = from; i < from + Batch && i <= MaxSteps; i++) silent = who[i] == null ? silent + 1 : 0;
            }
            StringBuilder b = new StringBuilder("{\"type\":\"trace\",\"ip\":" + Json.Str(ip) + ",\"hops\":[");
            int n = 0;
            for (int i = 1; i <= MaxSteps && (end == 0 || i < end); i++)
            {
                if (who[i] == null) continue; // this one keeps silent
                if (n++ > 0) b.Append(',');
                b.Append('[').Append(i).Append(',').Append(Json.Str(who[i].ToString())).Append(',').Append(Json.Num(best[i])).Append(']');
            }
            Program.Emit(b.Append("],\"end\":").Append(end > 0 ? Json.Num(best[end]) : "null").Append('}').ToString());
        }

        private static void Step(IPAddress target, int from, int to, IPAddress[] who, double[] best, ref int end)
        {
            int left = to - from + 1, reached = 0;
            object gate = new object();
            byte[] empty = new byte[0];
            List<Ping> pings = new List<Ping>();
            using (ManualResetEvent done = new ManualResetEvent(false))
            {
                for (int ttl = from; ttl <= to; ttl++)
                {
                    int step = ttl;
                    Ping p = new Ping();
                    pings.Add(p);
                    Stopwatch w = new Stopwatch();
                    p.PingCompleted += delegate(object s, PingCompletedEventArgs e)
                    {
                        double ms = w.Elapsed.TotalMilliseconds;
                        lock (gate)
                        {
                            if (e.Error == null && !e.Cancelled && (e.Reply.Status == IPStatus.TtlExpired || e.Reply.Status == IPStatus.Success))
                            {
                                if (who[step] == null || ms < best[step]) best[step] = ms;
                                who[step] = e.Reply.Address;
                                if (e.Reply.Status == IPStatus.Success && (reached == 0 || step < reached)) reached = step;
                            }
                            if (--left == 0) done.Set();
                        }
                    };
                    w.Start();
                    p.SendAsync(target, Timeout, empty, new PingOptions(ttl, true), null);
                }
                done.WaitOne(Timeout + 3000);
            }
            foreach (Ping p in pings) p.Dispose();
            if (reached > 0 && (end == 0 || reached < end)) end = reached;
        }
    }
}
