using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text;
using System.Threading;

namespace PcPulse
{
    // Who carries this computer's traffic? Windows does not know the provider's name, but the first public address on
    // the way out belongs to it. So a few empty packets with a short life are sent towards a server the computer is
    // already connected to. Each step on the way answers when a packet's life ends there. The search stops at the
    // first public address, so normally nothing gets further than the provider itself.
    internal static class Route
    {
        private const int MaxSteps = 8, Tries = 3, Timeout = 900;
        private static readonly AutoResetEvent Wake = new AutoResetEvent(false);

        public static void Start()
        {
            NetworkChange.NetworkAddressChanged += delegate { Wake.Set(); };
            Thread t = new Thread(delegate()
            {
                Thread.Sleep(2500);
                while (true)
                {
                    bool found = false;
                    try { found = Probe(); }
                    catch (Exception e) { Program.EmitError("route", e); }
                    if (Wake.WaitOne(found ? 600000 : 30000)) Thread.Sleep(4000); // another network: look again once it has settled
                }
            });
            t.IsBackground = true;
            t.Start();
        }

        private static bool Probe()
        {
            IPAddress target = Target();
            if (target == null) return false;
            StringBuilder b = new StringBuilder("{\"type\":\"route\",\"hops\":[");
            bool found = false;
            int n = 0;
            using (Ping ping = new Ping())
            {
                byte[] empty = new byte[0];
                for (int ttl = 1; ttl <= MaxSteps && !found; ttl++)
                {
                    IPAddress who = null;
                    double best = double.MaxValue;
                    for (int i = 0; i < Tries; i++)
                    {
                        Stopwatch w = Stopwatch.StartNew();
                        PingReply r = ping.Send(target, Timeout, empty, new PingOptions(ttl, true));
                        if (r.Status != IPStatus.TtlExpired && r.Status != IPStatus.Success) break;
                        who = r.Address;
                        best = Math.Min(best, w.Elapsed.TotalMilliseconds);
                    }
                    if (who == null) continue; // this step keeps silent
                    if (n++ > 0) b.Append(',');
                    b.Append('[').Append(Json.Str(who.ToString())).Append(',').Append(Json.Num(best)).Append(']');
                    found = IsPublic(who);
                }
            }
            if (n > 0) Program.Emit(b.Append("]}").ToString());
            return found;
        }

        private static IPAddress Target()
        {
            foreach (TcpConnectionInformation c in IPGlobalProperties.GetIPGlobalProperties().GetActiveTcpConnections())
                if (c.State == TcpState.Established && IsPublic(c.RemoteEndPoint.Address)) return c.RemoteEndPoint.Address;
            return null;
        }

        private static bool IsPublic(IPAddress a)
        {
            if (a.AddressFamily != AddressFamily.InterNetwork) return false;
            byte[] p = a.GetAddressBytes();
            if (p[0] == 0 || p[0] == 10 || p[0] == 127 || p[0] >= 224) return false;
            if (p[0] == 192 && p[1] == 168 || p[0] == 169 && p[1] == 254) return false;
            return !(p[0] == 172 && p[1] >= 16 && p[1] < 32 || p[0] == 100 && p[1] >= 64 && p[1] < 128);
        }
    }
}
