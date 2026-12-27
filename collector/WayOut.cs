using System;
using System.Collections.Generic;

namespace PcPulse
{
    // Which network card leads to the internet.
    internal static class WayOut
    {
        internal sealed class Card { public bool Physical, On; public long Received; } // Received: bytes since the last look
        internal sealed class Way { public int Card, Prefix; public long Cost; }

        // Windows answers this itself, but while the router is silent for a moment it names any card that is left,
        // also a virtual one such as Radmin VPN that leads only to its own network. So a virtual card has to be
        // the cheapest way in the routing table as well, as it is with a real VPN.
        internal static int Choose(int windows, List<Way> ways, Dictionary<int, Card> cards)
        {
            Card c;
            if (!cards.TryGetValue(windows, out c) || c.Physical) return windows;
            bool any = false;
            foreach (Card x in cards.Values) any |= x.Physical && x.On;
            if (!any) return -1; // no cable and no Wi-Fi: a virtual card alone reaches nothing
            Way first = null;
            foreach (Way w in ways) if (first == null || w.Prefix > first.Prefix || (w.Prefix == first.Prefix && w.Cost < first.Cost)) first = w;
            if (first == null || first.Card == windows) return windows;
            int best = windows; long got = -1, cost = 0;
            foreach (Way w in ways)
            {
                if (!cards.TryGetValue(w.Card, out c) || !c.Physical || !c.On) continue;
                if (c.Received > got || (c.Received == got && w.Cost < cost)) { best = w.Card; got = c.Received; cost = w.Cost; }
            }
            return best;
        }

        // Every way in the routing table that fits the address (IPv4, a plain table lookup, nothing is sent).
        internal static List<Way> Read(uint address)
        {
            List<Way> list = new List<Way>();
            int size = 0;
            Native.GetIpForwardTable(null, ref size, false);
            if (size < 4) return list;
            byte[] t = new byte[size + 560]; // room for ten more, the table can grow in between
            size = t.Length;
            if (Native.GetIpForwardTable(t, ref size, false) != 0) return list;
            int count = BitConverter.ToInt32(t, 0);
            for (int i = 0, o = 4; i < count && o + 56 <= t.Length; i++, o += 56) // MIB_IPFORWARDROW
            {
                uint to = BitConverter.ToUInt32(t, o), mask = BitConverter.ToUInt32(t, o + 4);
                if ((address & mask) != to) continue;
                int bits = 0;
                for (uint m = mask; m != 0; m &= m - 1) bits++;
                list.Add(new Way { Card = BitConverter.ToInt32(t, o + 16), Prefix = bits, Cost = BitConverter.ToUInt32(t, o + 36) });
            }
            return list;
        }
    }
}
