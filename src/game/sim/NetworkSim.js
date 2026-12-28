// True deterministic mini-network simulator driving Network Orbital Sector ("The Lost Packet"):
// Actually evaluates Subnet/IP collisions, Default Gateway, DNS A-record lookups,
// hop-by-hop Routing Tables with real TTL decrement & Routing Loop detection, and TCP 3-Way Handshake.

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
      auxDockIp: '192.168.1.10', // Initial BUG #1: Duplicate IP conflict with Origin Habitat!
      switchGateway: '0.0.0.0',  // Initial BUG #2: Default Gateway not set / Router offline
      routerPowered: false,
      dnsDishTarget: 'void',     // 'void' | 'relay' | 'sanctum'
      dnsRecordIp: '',           // Initial BUG #3: Missing A-record for core.pulse.space
      // Initial BUG #4: Routing loop between Alpha <-> Beta (Beta->Sanctum physical laser severed!)
      routes: {
        router: 'alpha',         // 'alpha' | 'beta'
        alpha: 'beta',           // 'beta' | 'gamma'
        beta: 'alpha',           // 'alpha' | 'broken_direct' (direct link to sanctum is physically broken)
        gamma: 'sanctum',        // 'sanctum' | 'alpha'
      },
      handshakeStep: 0,          // 0 = none, 1 = SYN, 2 = SYN-ACK, 3 = ACK (established!)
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

  // Puzzle 1 action: Assign IP to Auxiliary Dock Terminal on Switch Ring
  setAuxDockIp(ip) {
    this.state.auxDockIp = String(ip).trim();
    return this.diagnose();
  }

  // Puzzle 2 action: Power on Router Spire & set Default Gateway on LAN
  configureGateway(ip = GATEWAY_IP, powered = true) {
    this.state.routerPowered = !!powered;
    this.state.switchGateway = String(ip).trim();
    return this.diagnose();
  }

  // Puzzle 3 action: Aim DNS Observatory Telescope & commit A-record
  configureDns(dishTarget, recordIp) {
    if (dishTarget) this.state.dnsDishTarget = dishTarget;
    if (recordIp !== undefined) this.state.dnsRecordIp = String(recordIp).trim();
    return this.diagnose();
  }

  // Puzzle 4 action: Update next-hop entry in a transit node's routing table
  setRouteHop(nodeId, nextHop) {
    if (Object.hasOwn(this.state.routes, nodeId)) {
      this.state.routes[nodeId] = nextHop;
    }
    return this.diagnose();
  }

  // Puzzle 5 action: Advance or complete TCP 3-Way Handshake (SYN -> SYN-ACK -> ACK)
  advanceHandshake(step) {
    const diag = this.diagnose();
    if (!diag.routeOk) return diag;
    if (step !== undefined) this.state.handshakeStep = Math.max(this.state.handshakeStep, step);
    else this.state.handshakeStep = Math.min(3, this.state.handshakeStep + 1);
    return this.diagnose();
  }

  // Runs a full live packet simulation from Origin Habitat -> Server Sanctum!
  diagnose() {
    const s = this.state;

    // 1. Check LAN / Switch IP uniqueness & subnet validity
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

    // 2. Check Default Gateway & Router Spire power
    const gatewayOk = lanOk && s.routerPowered && s.switchGateway === GATEWAY_IP;
    const gatewayError = !lanOk ? 'blocked_by_lan' : !s.routerPowered ? 'router_unpowered' : s.switchGateway !== GATEWAY_IP ? 'bad_gateway_ip' : null;

    // 3. Check DNS Resolution for core.pulse.space
    const dnsOk = gatewayOk && s.dnsDishTarget === 'sanctum' && s.dnsRecordIp === SANCTUM_IP;
    const dnsError = !gatewayOk
      ? 'blocked_by_gateway'
      : s.dnsDishTarget !== 'sanctum'
        ? 'dish_misaligned'
        : s.dnsRecordIp !== SANCTUM_IP
          ? 'nxdomain_or_wrong_ip'
          : null;

    // 4. Trace hop-by-hop across Transit Relay Belt with real TTL = 4!
    const hops = ['origin', 'switch'];
    let ttl = 4;
    let packetOutcome = 'delivered';

    if (!lanOk) {
      packetOutcome = lanError;
    } else {
      hops.push('router');
      if (!gatewayOk) {
        packetOutcome = gatewayError;
      } else if (!dnsOk) {
        hops.push('dns');
        packetOutcome = dnsError;
      } else {
        // Real hop-by-hop routing with TTL decrement!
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

    // Active Hard-Light Bridges unlocked physically by real network layer restoration!
    const bridges = {
      origin_switch: true,          // local physical tether always present
      switch_router: lanOk,         // unlocks once LAN IP collision is fixed!
      router_dns: gatewayOk,        // unlocks once Router Gateway is online!
      router_relay: dnsOk,          // unlocks once DNS resolves core.pulse.space!
      relay_sanctum: routeOk,       // unlocks once TTL routing loop is resolved & packets reach Sanctum!
    };

    return {
      lanOk,
      lanError,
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
