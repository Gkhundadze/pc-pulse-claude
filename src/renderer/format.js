// tiny DOM builder: text always goes in as text, never as markup
export function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
  return e;
}

const NS = 'http://www.w3.org/2000/svg';
const SHAPES = {
  down: '<path d="M2 12 L15 9 A3 3 0 1 1 15 15 Z"/>',
  up: '<path d="M4 6l6 6-6 6M12 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  read: '<path d="M12 2.5l8.2 4.700v9.600L12 21.500l-8.200-4.700V7.200zM3.800 7.200L12 12l8.200-4.800M12 12v9.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  write: '<path d="M6 2.500h8l5 5V21.500H6z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><path d="M9 12h7M9 16h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  disk: '<rect x="3" y="6" width="18" height="12" rx="2.500" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M7 14.500h5" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/><circle cx="16.500" cy="14.500" r="1.300"/>',
  live: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="4"/>',
  input: '<circle cx="12" cy="12" r="6.500"/>',
  hex: '<path d="M12 3l7.800 4.500v9L12 21l-7.800-4.500v-9z"/>',
  cpu: '<path d="M12 1.5 L14 10 L22.500 12 L14 14 L12 22.500 L10 14 L1.500 12 L10 10 Z"/>',
  gpu: '<path d="M12 4 L21 19.500 L3 19.500 Z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>',
  ram: '<rect x="3" y="8" width="18" height="8" rx="1.500"/><path d="M6 19v-3M10 19v-3M14 19v-3M18 19v-3" stroke="currentColor" stroke-width="1.600"/>',
  net: '<path d="M4 10a11.500 11.500 0 0 1 16 0M7 13.600a7 7 0 0 1 10 0" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/><circle cx="12" cy="17.500" r="1.800"/>',
  router: '<rect x="3" y="13" width="18" height="6.500" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 13V5M17 13V5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="7.500" cy="16.200" r="1"/><circle cx="11" cy="16.200" r="1"/>',
  cable: '<path d="M4 4h7v6H4zM7.500 10v4c0 6 9 6 9 0V9M13 4h7v5h-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  home: '<path d="M4 11.500L12 4.500l8 7M6.500 10v9.500h11V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  orbit: '<ellipse cx="12" cy="12" rx="9.500" ry="4" fill="none" stroke="currentColor" stroke-width="1.900"/><circle cx="12" cy="12" r="2.600"/><path d="M17.500 17.500l3-1.800-.4 3.400z"/>',
  panels: '<rect x="3" y="4.500" width="18" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.900"/><path d="M8 4.500v15M8 15h13" stroke="currentColor" stroke-width="1.900"/>',
  modes: '<circle cx="6" cy="16.500" r="3.600" fill="none" stroke="currentColor" stroke-width="1.900"/><rect x="14.500" y="13" width="7" height="7" rx="1.200" fill="none" stroke="currentColor" stroke-width="1.900"/><path d="M12 3l3.800 6.600H8.200z" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round"/>',
  road: '<ellipse cx="12" cy="12" rx="6.200" ry="4.200" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M2 6.500c3 0 4 1 5.500 2.500M22 6.500c-3 0-4 1-5.500 2.500M2 17.500c3 0 4-1 5.500-2.500M22 17.500c-3 0-4-1-5.500-2.500" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round"/>',
  galaxy: '<circle cx="12" cy="12" r="2.200"/><path d="M12 6c5 0 7.500 3 7.500 6.500M12 18c-5 0-7.500-3-7.500-6.500M18 12c0 5-3 8-7 8.500M6 12c0-5 3-8 7-8.500" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/>',
  circuit: '<path d="M4 5h6l4 4h6M4 12h4l3 3h5M4 19h5" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round"/><circle cx="20.500" cy="9" r="1.800"/><circle cx="17.500" cy="15" r="1.800"/><circle cx="10.500" cy="19" r="1.800"/>',
  chill: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  move: '<path d="M12 2.500v19M2.500 12h19M9 5.500l3-3 3 3M9 18.500l3 3 3-3M5.500 9l-3 3 3 3M18.500 9l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/>',
  focus: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  k_browser: '<circle cx="12" cy="12" r="8.500"/>', k_chat: '<path d="M6 4h12a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-7l-4.500 4v-4H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"/>',
  k_game: '<path d="M12 2.500l8 9.500-8 9.500-8-9.500z"/>', k_dev: '<rect x="4.500" y="4.500" width="15" height="15" rx="3"/>', k_media: '<path d="M6 4.500a1 1 0 0 1 1.500-.900l12 7.500a1 1 0 0 1 0 1.800l-12 7.500A1 1 0 0 1 6 19.500z"/>',
  k_security: '<path d="M12 2.500l8 2.800c.3 8-2.500 13-8 16.200C6.500 18.300 3.700 13.300 4 5.300z"/>', k_system: '<path d="M12 2.500l8.200 4.700v9.600L12 21.500l-8.200-4.700V7.200z"/>',
  k_cloud: '<path d="M7 18.500a4.500 4.500 0 0 1-.5-9 6 6 0 0 1 11.500 1.200 4 4 0 0 1-.5 7.800z"/>', k_office: '<rect x="5.500" y="2.500" width="13" height="19" rx="2"/>',
  k_driver: '<path d="M12 2l1.800 3 3.300-1 .400 3.500 3.500.900-1.500 3.100 2.500 2.500-3 1.800.400 3.500-3.500.200L14.500 23 12 20.500 9.500 23l-1.400-3.500-3.500-.200.400-3.500-3-1.800L4.500 11.500 3 8.400l3.500-.900L6.900 4l3.300 1z"/>',
  k_ai: '<path d="M12 2.500l8.500 6.200-3.300 10H6.800l-3.300-10z"/>', k_app: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/>', k_self: '<path d="M12 21C4 15 2.500 11 2.500 8a4.700 4.700 0 0 1 9.500-1.500A4.700 4.700 0 0 1 21.500 8c0 3-1.500 7-9.500 13z"/>',
  ball: '<circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.500a8.500 8.500 0 0 1 8.500 8.500" fill="none" stroke="#f9cc21" stroke-width="3" stroke-linecap="round"/>',
  star: '<circle cx="6" cy="14" r="1.700"/><circle cx="13" cy="8" r="2.300"/><circle cx="18" cy="16" r="1.400"/>',
  open: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
  pause: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>',
  provider: '<path d="M12 9v12M8 21h8M7.800 12.200a6 6 0 0 1 0-8.400M16.200 12.200a6 6 0 0 0 0-8.400M4.900 15a10 10 0 0 1 0-14M19.100 15a10 10 0 0 0 0-14" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round"/><circle cx="12" cy="8" r="2"/>',
  transit: '<path d="M12 6.500l4.600 5.500-4.600 5.500-4.600-5.500z"/><ellipse cx="12" cy="12" rx="10" ry="3.800" fill="none" stroke="currentColor" stroke-width="1.800"/>',
  core: '<path d="M7 21l1.800-7h6.400L17 21zM9.500 12.500l.8-4h3.400l.8 4zM11.200 7V3.500h1.600V7z"/>',
  ix: '<circle cx="12" cy="12" r="7.200" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.500v19M2.500 12h19M5.300 5.300l13.400 13.400M18.700 5.300L5.300 18.700" stroke="currentColor" stroke-width="1.500"/><circle cx="12" cy="12" r="2.600"/>',
  gate: '<path d="M5 20.500V12a7 7 0 0 1 14 0v8.500" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M2.500 20.500h19" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  cdn: '<ellipse cx="12" cy="6" rx="8" ry="2.800"/><path d="M4 10.500c0 1.600 3.600 2.800 8 2.800s8-1.200 8-2.800M4 15c0 1.600 3.600 2.800 8 2.800s8-1.200 8-2.800M4 19c0 1.600 3.600 2.800 8 2.800s8-1.200 8-2.800" fill="none" stroke="currentColor" stroke-width="1.900"/>',
  cloud: '<path d="M3 8.500h5V21H3zM9.500 3h5v18h-5zM16 10.500h5V21h-5z" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/><path d="M11 7h2M11 10.500h2M11 14h2M4.700 12.500h1.600M4.700 16h1.600M17.700 14h1.600M17.700 17.200h1.600" stroke="currentColor" stroke-width="1.700"/>',
  balancer: '<circle cx="12" cy="4.500" r="2.500"/><path d="M12 7v5M4.500 15.500V12h15v3.500M12 12v3.500" fill="none" stroke="currentColor" stroke-width="1.800"/><rect x="2" y="15.500" width="5" height="5.500" rx="1"/><rect x="9.500" y="15.500" width="5" height="5.500" rx="1"/><rect x="17" y="15.500" width="5" height="5.500" rx="1"/>',
  server: '<rect x="5.500" y="3" width="13" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.500 7.500h7M8.500 11h7M8.500 14.500h7" stroke="currentColor" stroke-width="1.800"/>',
  pc: '<rect x="5" y="4.500" width="14" height="10" rx="1.500" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.500 18.500h19" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  sea: '<path d="M2 9c2.500-2.500 4.500-2.500 7 0s4.500 2.500 7 0 4-2.300 6-.6M2 16c2.500-2.500 4.500-2.500 7 0s4.500 2.500 7 0 4-2.300 6-.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  power: '<path d="M13 2L5 13.500h6L10 22l8.500-12h-6z"/>',
  warn: '<path d="M12 3L22.500 20.500h-21z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><path d="M12 9.500v5M12 17.200v.6" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  screen: '<rect x="2.500" y="5" width="11" height="8.500" rx="1.500" fill="none" stroke="currentColor" stroke-width="1.900"/><rect x="11" y="11" width="10.500" height="8" rx="1.500" fill="none" stroke="currentColor" stroke-width="1.900"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  min: '<path d="M5 18h14" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  help: '<path d="M9 9.200a3 3 0 1 1 4.300 2.700c-.9.500-1.300 1-1.300 2.100M12 17.600v.4" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
};
SHAPES.k_tool = SHAPES.k_driver;
export function icon(name, cls = '') {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', `i i-${name} ${cls}`);
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('fill', 'currentColor');
  s.innerHTML = SHAPES[name]; // constant markup from the table above
  return s;
}
