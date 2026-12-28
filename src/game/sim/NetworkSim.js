// True deterministic mini-network & hardware simulator driving District 01 (NIC PCB District + Cosmic Network Nodes):
// Evaluates LAN Chip IP collisions, Magnetics Surge Isolation (H5007NL), Router Default Gateway,
// DNS A-record lookups, hop-by-hop Routing Tables with real TTL decrement & loop detection, and TCP Handshake.

export const VALID_SUBNET_PREFIX = '192.168.1.';
export const GATEWAY_IP = '192.168.1.1';
export const ORIGIN_IP = '192.168.1.10';
export const SANCTUM_DOMAIN = 'core.pulse.space';
export const SANCTUM_IP = '104.21.44.12';

export class NetworkSim {
  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      originIp: ORIGIN_IP,
      auxDockIp: '192.168.1.10', // Fault 1 on LAN Controller Chip: Duplicate IP collision!
      surgeFiltered: false,      // Fault 2 on PCB Magnetics (H5007NL): High-voltage surges blocking RJ-45 harbor!
      switchGateway: '0.0.0.0',  // Fault 3 on Router Node: Default Gateway offline
      routerPowered: false,
      dnsDishTarget: 'void',     // Fault 4 on DNS Node: Laser dish misaligned & A-record empty
      dnsRecordIp: '',
      routes: {                  // Fault 5 on Transit Relay Node: Alpha <-> Beta Routing Loop (TTL expires!)
        router: 'alpha',
        alpha: 'beta',
        beta: 'alpha',
        gamma: 'sanctum',
      },
      handshakeStep: 0,          // Fault 6 on Cloud Server Node: 3-Way TCP Handshake (SYN -> SYN-ACK -> ACK)
    };
  }

  serialize() {
    return JSON.parse(JSON.stringify(this.state));
  }

  hydrate(saved) {
    if (!saved || typeof saved !== 'object') return;
    Object.assign(this.state, saved);
    if (saved.routes) this.state.routes = { ...this.state.routes, ...saved.routes };
  }

  setAuxDockIp(ip) {
    this.state.auxDockIp = String(ip).trim();
    return this.diagnose();
  }

  toggleSurgeFilter(force) {
    this.state.surgeFiltered = force !== undefined ? !!force : !this.state.surgeFiltered;
    return this.diagnose();
  }

  configureGateway(ip = GATEWAY_IP, powered = true) {
    this.state.routerPowered = !!powered;
    this.state.switchGateway = String(ip).trim();
    return this.diagnose();
  }

  configureDns(dishTarget, recordIp) {
    if (dishTarget) this.state.dnsDishTarget = dishTarget;
    if (recordIp !== undefined) this.state.dnsRecordIp = String(recordIp).trim();
    return this.diagnose();
  }

  setRouteHop(nodeId, nextHop) {
    if (Object.hasOwn(this.state.routes, nodeId)) {
      this.state.routes[nodeId] = nextHop;
    }
    return this.diagnose();
  }

  advanceHandshake(step) {
    const diag = this.diagnose();
    if (!diag.routeOk) return diag;
    if (step !== undefined) this.state.handshakeStep = Math.max(this.state.handshakeStep, step);
    else this.state.handshakeStep = Math.min(3, this.state.handshakeStep + 1);
    return this.diagnose();
  }

  diagnose() {
    const s = this.state;

    // 1. LAN Chip IP uniqueness on 192.168.1.0/24
    const sameSubnet = s.auxDockIp.startsWith(VALID_SUBNET_PREFIX);
    const oct = Number(s.auxDockIp.slice(VALID_SUBNET_PREFIX.length));
    const validHostOctet = sameSubnet && Number.isInteger(oct) && oct >= 2 && oct <= 254;
    const collidesOrigin = s.auxDockIp === s.originIp;
    const collidesGateway = s.auxDockIp === GATEWAY_IP;
    const lanError = collidesOrigin
      ? 'ip_conflict_origin'
      : collidesGateway
        ? 'ip_conflict_gateway'
        : !validHostOctet
          ? 'wrong_subnet'
          : null;
    const lanOk = lanError === null;

    // 2. PCB Magnetics Transformer isolation (clears voltage surges & opens RJ-45 Port bridge to Router Node!)
    const boardExitOk = lanOk && !!s.surgeFiltered;

    // 3. Router Node Default Gateway
    const gatewayOk = boardExitOk && s.routerPowered && s.switchGateway === GATEWAY_IP;
    const gatewayError = !boardExitOk ? 'blocked_by_board' : !s.routerPowered ? 'router_unpowered' : s.switchGateway !== GATEWAY_IP ? 'bad_gateway_ip' : null;

    // 4. DNS Star-Node Resolution
    const dnsOk = gatewayOk && s.dnsDishTarget === 'sanctum' && s.dnsRecordIp === SANCTUM_IP;
    const dnsError = !gatewayOk
      ? 'blocked_by_gateway'
      : s.dnsDishTarget !== 'sanctum'
        ? 'dish_misaligned'
        : s.dnsRecordIp !== SANCTUM_IP
          ? 'nxdomain_or_wrong_ip'
          : null;

    // 5. Hop-by-hop Transit Relay Routing with TTL = 4
    const hops = ['pcie', 'lan_chip', 'rj45'];
    let ttl = 4;
    let packetOutcome = 'delivered';

    if (!lanOk) {
      hops.length = 2;
      packetOutcome = lanError;
    } else if (!s.surgeFiltered) {
      packetOutcome = 'voltage_surge';
    } else {
      hops.push('router');
      if (!gatewayOk) {
        packetOutcome = gatewayError;
      } else if (!dnsOk) {
        hops.push('dns');
        packetOutcome = dnsError;
      } else {
        let cur = 'router';
        const visitedCounts = { router: 1 };
        while (ttl > 0 && cur !== 'sanctum') {
          const next = s.routes[cur];
          if (!next || next === 'broken_direct') {
            hops.push('broken_link');
            packetOutcome = 'link_severed';
            break;
          }
          ttl--;
          hops.push(next);
          visitedCounts[next] = (visitedCounts[next] ?? 0) + 1;
          cur = next;
          if (cur === 'sanctum') {
            packetOutcome = 'delivered';
            break;
          }
          if (ttl === 0) {
            packetOutcome = visitedCounts[cur] > 1 ? 'ttl_loop_expired' : 'ttl_expired';
            break;
          }
        }
      }
    }

    const routeOk = dnsOk && packetOutcome === 'delivered';
    const connected = routeOk && s.handshakeStep >= 3;

    const bridges = {
      rj45_router: boardExitOk, // Bridge from Motherboard RJ-45 Harbor out to Cosmic Router Node!
      router_dns: gatewayOk,
      router_relay: dnsOk,
      relay_sanctum: routeOk,
    };

    return {
      lanOk,
      lanError,
      surgeFiltered: !!s.surgeFiltered,
      boardExitOk,
      gatewayOk,
      gatewayError,
      dnsOk,
      dnsError,
      routeOk,
      connected,
      handshakeStep: s.handshakeStep,
      ttlRemaining: routeOk ? ttl : 0,
      packetOutcome,
      hops,
      bridges,
    };
  }
}
