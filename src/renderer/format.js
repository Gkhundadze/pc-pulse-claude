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

// Realistic, detailed duo-tone & multi-stroke 24x24 SVG icon library (backwards-compatible with all main & frontend-world keys).
const SHAPES = {
  // ---- Data flow & system telemetry ----
  down: '<path d="M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><rect x="4" y="18" width="16" height="2.6" rx="1.3" opacity=".45"/>',
  up: '<path d="M4 6l6 6-6 6M12 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  read: '<path d="M12 2.5l8.2 4.7v9.6L12 21.5l-8.2-4.7V7.2z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M3.8 7.2L12 12l8.2-4.8M12 12v9.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  write: '<path d="M6 2.5h8l5 5V21.5H6z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14 2.5v5h5M9 12.5h7M9 16.2h5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  disk: '<rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.9"/><rect x="5.5" y="8" width="5" height="5" rx="1" opacity=".55"/><path d="M13 9.5h5M13 12.5h3.5M6 15.5h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="17.2" cy="15.5" r="1.3"/>',
  ssd: '<rect x="2.5" y="6.5" width="19" height="11" rx="2.2" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.9"/><rect x="5" y="8.8" width="4.5" height="6.4" rx=".8" opacity=".65"/><rect x="11" y="8.8" width="4.5" height="6.4" rx=".8" opacity=".65"/><path d="M21.5 9v2M21.5 13v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="18.2" cy="12" r="1.2"/>',
  live: '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8" opacity=".75"/><circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 2.5" opacity=".45"/>',
  input: '<rect x="6.5" y="3" width="11" height="18" rx="5.5" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.9"/><path d="M12 6.5v4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
  hex: '<path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',

  // ---- Realistic Hardware Icons (CPU, GPU, RAM, Laptop, Motherboard, BIOS, Router, Globe) ----
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2.2" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.9"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 3v3M12 3v3M15 3v3M9 18v3M12 18v3M15 18v3M3 9h3M3 12h3M3 15h3M18 9h3M18 12h3M18 15h3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  gpu: '<rect x="2.5" y="6" width="18.5" height="11" rx="2.2" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.9"/><circle cx="8.5" cy="11.5" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="15.8" cy="11.5" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8.5" cy="11.5" r="1"/><circle cx="15.8" cy="11.5" r="1"/><path d="M6 17v2.5h5V17M2.5 4.5v15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  ram: '<rect x="2.5" y="7" width="19" height="8.5" rx="1.6" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.9"/><rect x="5" y="9.3" width="2.8" height="4" rx=".5"/><rect x="9.1" y="9.3" width="2.8" height="4" rx=".5"/><rect x="13.2" y="9.3" width="2.8" height="4" rx=".5"/><rect x="17.2" y="9.3" width="2" height="4" rx=".5"/><path d="M5.5 15.5v2.8M9 15.5v2.8M12.5 15.5v2.8M16 15.5v2.8M18.8 15.5v2.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  laptop: '<rect x="4" y="4.5" width="16" height="11" rx="1.8" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.9"/><rect x="6.5" y="7" width="4.5" height="3.2" rx=".6" opacity=".6"/><path d="M13 8h4M13 10.6h3M2 18h20" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
  bios: '<rect x="5" y="4.5" width="14" height="15" rx="2" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.9"/><path d="M12 8v4m-2.8-2.3a4 4 0 1 0 5.6 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M3 8h2M3 12h2M3 16h2M19 8h2M19 12h2M19 16h2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  binary: '<rect x="3" y="3.5" width="18" height="17" rx="3" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.8"/><rect x="6.5" y="7.5" width="3.8" height="5" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15.5 7.5v5.2m-1.5-4l1.5-1.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5 15v2.5M8.2 15v2.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  temp: '<path d="M14 14.2V5.5a2 2 0 1 0-4 0v8.7a4 4 0 1 0 4 0z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="17.2" r="1.8"/><path d="M12 9v6.5M16.5 6h2.2M16.5 9.5h1.6M16.5 13h2.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  flame: '<path d="M12.5 2.5c.6 3.4-2.5 4.8-2.5 8 0 1.7 1.2 3 2.8 3 1.9 0 2.7-1.6 2.6-3.4 2.3 1.5 3.6 3.8 3.6 6.2A7 7 0 0 1 5 16.3c0-3.7 2.6-6.3 4.3-8.4.4 1.3 1.2 2 2 2-.6-2.5-.2-5.2 1.2-7.4z" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',

  // ---- Network, Router, Browser, Cloud, Server, DB, Security ----
  net: '<path d="M3.5 9.5a12 12 0 0 1 17 0M6.8 13.2a7.4 7.4 0 0 1 10.4 0" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="12" cy="17.4" r="2"/>',
  router: '<rect x="3" y="13" width="18" height="6.5" rx="2.2" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.9"/><path d="M7 13L5.5 5.5M17 13l1.5-7.5M12 13V7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="7" cy="16.2" r="1.1"/><circle cx="10.5" cy="16.2" r="1.1"/><circle cx="14" cy="16.2" r="1.1"/>',
  dns: '<rect x="4" y="3.5" width="16" height="17" rx="2.4" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.9"/><circle cx="11.5" cy="10.5" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M13.8 12.8l2.4 2.4M7.5 17h9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  edge: '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="12" rx="4.2" ry="9" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.4 9.2h17.2M3.4 14.8h17.2" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  globe: '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.9"/><ellipse cx="12" cy="12" rx="4.3" ry="9" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.3 12h17.4M5 7.5h14M5 16.5h14" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  browser: '<rect x="2.8" y="4" width="18.4" height="16" rx="2.6" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.9"/><path d="M2.8 8.8h18.4" stroke="currentColor" stroke-width="1.7"/><circle cx="5.8" cy="6.4" r=".95"/><circle cx="8.5" cy="6.4" r=".95"/><rect x="6" y="11.5" width="12" height="5.5" rx="1.2" fill="currentColor" fill-opacity=".28"/>',
  cable: '<path d="M4 4h6.5v5.5H4zM7.2 9.5v4.5c0 5.5 9.6 5.5 9.6 0V9M13.5 4H20v5h-6.5z" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
  server: '<rect x="4" y="3.2" width="16" height="5.2" rx="1.5" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="9.4" width="16" height="5.2" rx="1.5" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="15.6" width="16" height="5.2" rx="1.5" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8"/><circle cx="7" cy="5.8" r="1"/><circle cx="7" cy="12" r="1"/><circle cx="7" cy="18.2" r="1"/><path d="M11 5.8h6M11 12h6M11 18.2h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  db: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.9"/><path d="M4.5 5.5v13c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8v-13" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.9"/><path d="M4.5 10c0 1.5 3.4 2.7 7.5 2.7s7.5-1.2 7.5-2.7M4.5 14.4c0 1.5 3.4 2.7 7.5 2.7s7.5-1.2 7.5-2.7" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  shield: '<path d="M12 2.6l7.8 2.8c.2 7.6-2.4 12.6-7.8 16-5.4-3.4-8-8.4-7.8-16z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><rect x="9.3" y="10.8" width="5.4" height="4.4" rx="1" fill="currentColor"/><path d="M10.3 10.8V9.2a1.7 1.7 0 1 1 3.4 0v1.6" fill="none" stroke="currentColor" stroke-width="1.7"/>',

  // ---- Architecture, Code, Web & AI Concept Icons ----
  tree: '<rect x="8.8" y="3" width="6.4" height="4.2" rx="1.1" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="1.8"/><rect x="3" y="16" width="5.2" height="4.2" rx="1" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.7"/><rect x="9.4" y="16" width="5.2" height="4.2" rx="1" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.7"/><rect x="15.8" y="16" width="5.2" height="4.2" rx="1" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.2v4.3M5.6 16v-4.5h12.8V16M12 11.5V16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  layers: '<path d="M12 3.2l9 4.6-9 4.6-9-4.6z" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 12.2l9 4.6 9-4.6M3 16.4l9 4.6 9-4.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  loop: '<path d="M19.5 10A8 8 0 0 0 5.6 7.2M4.5 14a8 8 0 0 0 13.9 2.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5 4v3.8h3.8M19 20v-3.8h-3.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2"/>',
  atom: '<circle cx="12" cy="12" r="2.3"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(-30 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".55" transform="rotate(90 12 12)"/>',
  stack: '<rect x="4.5" y="4" width="15" height="3.8" rx="1.1" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.7"/><rect x="4.5" y="10.1" width="15" height="3.8" rx="1.1" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.7"/><rect x="4.5" y="16.2" width="15" height="3.8" rx="1.1" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.7"/>',
  queue: '<rect x="3" y="7" width="4.8" height="10" rx="1.2" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="1.7"/><rect x="9.6" y="7" width="4.8" height="10" rx="1.2" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.7"/><rect x="16.2" y="7" width="4.8" height="10" rx="1.2" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.7"/>',
  heap: '<rect x="3.5" y="4" width="7" height="7" rx="1.5" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.7"/><rect x="13.5" y="5" width="7" height="6" rx="1.5" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.7"/><rect x="7.5" y="13.5" width="9" height="6.8" rx="1.5" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.7"/><path d="M10.5 8.5l3 1M9 11l2 2.5M16 11l-2.5 2.5" stroke="currentColor" stroke-width="1.5"/>',
  box: '<rect x="3.2" y="4.2" width="17.6" height="15.6" rx="2.6" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.9"/><path d="M9.5 9.5L6.8 12l2.7 2.5M14.5 9.5l2.7 2.5-2.7 2.5M12.8 8.8l-1.6 6.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  bundler: '<path d="M12 2.8l8.2 4.6v9.2L12 21.2l-8.2-4.6V7.4z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M3.8 7.4L12 12l8.2-4.6M12 12v9.2M7.9 5.1l8.2 4.6" fill="none" stroke="currentColor" stroke-width="1.7"/>',
  git: '<circle cx="7" cy="6" r="2.2" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="7" cy="18" r="2.2" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="17" cy="9" r="2.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M7 8.2v7.6M17 11.2c0 3.5-3 4.2-10 4.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  projects: '<rect x="3.2" y="5" width="17.6" height="14" rx="3.2" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.9"/><path d="M8 10v4M6 12h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15.2" cy="10.8" r="1.2"/><circle cx="17.4" cy="13.2" r="1.2"/>',
  compass: '<circle cx="12" cy="12" r="8.8" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.9"/><path d="M15.8 8.2l-2.1 5.5-5.5 2.1 2.1-5.5z" fill="currentColor" fill-opacity=".35" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  a11y: '<circle cx="12" cy="5.2" r="2"/><path d="M5.5 9.2h13M12 9.5v5l-3 5.5M12 14.5l3 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  form: '<rect x="4" y="3.2" width="16" height="17.6" rx="2.4" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.9"/><rect x="7" y="6.8" width="10" height="2.6" rx=".8" opacity=".6"/><rect x="7" y="11" width="10" height="2.6" rx=".8" opacity=".6"/><rect x="7" y="15.5" width="6" height="2.6" rx="1.2"/>',
  kernel: '<circle cx="12" cy="12" r="3.6" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.9"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  jit: '<path d="M13.2 2.8L5.5 13.4h5.6L10.2 21.2l8.3-11h-5.6z" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  parser: '<path d="M4 6.5h10M4 12h7M4 17.5h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M16 9l4 3-4 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  cache: '<ellipse cx="12" cy="6.2" rx="7.8" ry="2.6" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="1.8"/><path d="M4.2 11.5c0 1.5 3.5 2.6 7.8 2.6s7.8-1.1 7.8-2.6M4.2 16.8c0 1.5 3.5 2.6 7.8 2.6s7.8-1.1 7.8-2.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',

  // ---- Controls & Main-branch compatibility icons ----
  home: '<path d="M4 11.5L12 4.5l8 7M6.5 10v9.5h11V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  orbit: '<ellipse cx="12" cy="12" rx="9.5" ry="4" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="12" r="2.6"/><path d="M17.5 17.5l3-1.8-.4 3.4z"/>',
  panels: '<rect x="3" y="4.5" width="18" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8 4.5v15M8 15h13" stroke="currentColor" stroke-width="1.9"/>',
  modes: '<circle cx="6" cy="16.5" r="3.6" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="14.5" y="13" width="7" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 3l3.8 6.6H8.2z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
  road: '<ellipse cx="12" cy="12" rx="6.2" ry="4.2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M2 6.5c3 0 4 1 5.5 2.5M22 6.5c-3 0-4 1-5.5 2.5M2 17.5c3 0 4-1 5.5-2.5M22 17.5c-3 0-4-1-5.5-2.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  galaxy: '<circle cx="12" cy="12" r="2.2"/><path d="M12 6c5 0 7.5 3 7.5 6.5M12 18c-5 0-7.5-3-7.5-6.5M18 12c0 5-3 8-7 8.5M6 12c0-5 3-8 7-8.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  circuit: '<path d="M4 5h6l4 4h6M4 12h4l3 3h5M4 19h5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="20.5" cy="9" r="1.8"/><circle cx="17.5" cy="15" r="1.8"/><circle cx="10.5" cy="19" r="1.8"/>',
  chill: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  move: '<path d="M12 2.5v19M2.5 12h19M9 5.5l3-3 3 3M9 18.5l3 3 3-3M5.5 9l-3 3 3 3M18.5 9l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  focus: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  k_browser: '<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="12" rx="3.8" ry="8.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.8 12h16.4" stroke="currentColor" stroke-width="1.4"/>',
  k_chat: '<path d="M6 4h12a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-7l-4.5 4v-4H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8"/>',
  k_game: '<rect x="3" y="6" width="18" height="12" rx="3.5" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8"/><path d="M8 10v4M6 12h4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="15.2" cy="11" r="1.1"/><circle cx="17.3" cy="13" r="1.1"/>',
  k_dev: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.6" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.8"/><path d="M9.5 9.5L7 12l2.5 2.5M14.5 9.5L17 12l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  k_media: '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.8"/><path d="M10 8.3l6.2 3.7-6.2 3.7z"/>',
  k_security: '<path d="M12 2.8l7.6 2.7c.2 7.6-2.4 12.4-7.6 15.7-5.2-3.3-7.8-8.1-7.6-15.7z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8"/>',
  k_system: '<path d="M12 2.5l8.2 4.7v9.6L12 21.5l-8.2-4.7V7.2z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8"/>',
  k_cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.2 4 4 0 0 1-.5 7.8z" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.8"/>',
  k_office: '<rect x="5" y="2.8" width="14" height="18.4" rx="2.2" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  k_driver: '<path d="M12 2l1.8 3 3.3-1 .4 3.5 3.5.9-1.5 3.1 2.5 2.5-3 1.8.4 3.5-3.5.2L14.5 23 12 20.5 9.5 23l-1.4-3.5-3.5-.2.4-3.5-3-1.8L4.5 11.5 3 8.4l3.5-.9L6.9 4l3.3 1z"/>',
  k_ai: '<circle cx="12" cy="12" r="2.4"/><ellipse cx="12" cy="12" rx="9" ry="3.8" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(35 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(-35 12 12)"/>',
  k_app: '<rect x="4" y="4" width="16" height="16" rx="3.8" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8"/><circle cx="9.2" cy="9.2" r="1.4"/><circle cx="14.8" cy="9.2" r="1.4"/><circle cx="9.2" cy="14.8" r="1.4"/><circle cx="14.8" cy="14.8" r="1.4"/>',
  k_self: '<path d="M12 21C4 15 2.5 11 2.5 8a4.7 4.7 0 0 1 9.5-1.5A4.7 4.7 0 0 1 21.5 8c0 3-1.5 7-9.5 13z"/>',
  ball: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5" fill="none" stroke="#f9cc21" stroke-width="3" stroke-linecap="round"/>',
  star: '<circle cx="6" cy="14" r="1.7"/><circle cx="13" cy="8" r="2.3"/><circle cx="18" cy="16" r="1.4"/>',
  open: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  pause: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>',
  provider: '<path d="M12 9v12M8 21h8M7.8 12.2a6 6 0 0 1 0-8.4M16.2 12.2a6 6 0 0 0 0-8.4M4.9 15a10 10 0 0 1 0-14M19.1 15a10 10 0 0 0 0-14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="8" r="2"/>',
  transit: '<path d="M12 6.5l4.6 5.5-4.6 5.5-4.6-5.5z"/><ellipse cx="12" cy="12" rx="10" ry="3.8" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  core: '<path d="M7 21l1.8-7h6.4L17 21zM9.5 12.5l.8-4h3.4l.8 4zM11.2 7V3.5h1.6V7z"/>',
  ix: '<circle cx="12" cy="12" r="7.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v19M2.5 12h19M5.3 5.3l13.4 13.4M18.7 5.3L5.3 18.7" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="2.6"/>',
  gate: '<path d="M5 20.5V12a7 7 0 0 1 14 0v8.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M2.5 20.5h19" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
  cdn: '<ellipse cx="12" cy="6" rx="8" ry="2.8" fill="currentColor" fill-opacity=".26" stroke="currentColor" stroke-width="1.8"/><path d="M4 10.5c0 1.6 3.6 2.8 8 2.8s8-1.2 8-2.8M4 15c0 1.6 3.6 2.8 8 2.8s8-1.2 8-2.8M4 19c0 1.6 3.6 2.8 8 2.8s8-1.2 8-2.8" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  cloud: '<path d="M3 8.5h5V21H3zM9.5 3h5v18h-5zM16 10.5h5V21h-5z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M11 7h2M11 10.5h2M11 14h2M4.7 12.5h1.6M4.7 16h1.6M17.7 14h1.6M17.7 17.2h1.6" stroke="currentColor" stroke-width="1.7"/>',
  balancer: '<circle cx="12" cy="4.5" r="2.5"/><path d="M12 7v5M4.5 15.5V12h15v3.5M12 12v3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="2" y="15.5" width="5" height="5.5" rx="1"/><rect x="9.5" y="15.5" width="5" height="5.5" rx="1"/><rect x="17" y="15.5" width="5" height="5.5" rx="1"/>',
  pc: '<rect x="3.5" y="4" width="17" height="11" rx="1.8" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.9"/><path d="M9.5 15v3.5M14.5 15v3.5M7 18.8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  sea: '<path d="M2 9c2.5-2.5 4.5-2.5 7 0s4.5 2.5 7 0 4-2.3 6-.6M2 16c2.5-2.5 4.5-2.5 7 0s4.5 2.5 7 0 4-2.3 6-.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  power: '<path d="M13 2L5 13.5h6L10 22l8.5-12h-6z"/>',
  battery: '<rect x="2.5" y="7" width="17" height="10" rx="2.2" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.9"/><path d="M21.2 10v4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="5.2" y="9.6" width="3.2" height="4.8" rx=".7"/><rect x="9.6" y="9.6" width="3.2" height="4.8" rx=".7"/><rect x="14" y="9.6" width="3.2" height="4.8" rx=".7" opacity=".45"/>',
  satellite: '<rect x="9.5" y="9.5" width="5" height="5" rx="1" transform="rotate(45 12 12)" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.8"/><rect x="2.8" y="4.8" width="5.5" height="3.4" rx=".7" transform="rotate(45 5.5 6.5)" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="15.7" y="15.8" width="5.5" height="3.4" rx=".7" transform="rotate(45 18.4 17.5)" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M6.5 17.5a4.5 4.5 0 0 1 0-6.4M4 20a8 8 0 0 1 0-11.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  warn: '<path d="M12 3L22.5 20.5h-21z" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.5v5M12 17.2v.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  screen: '<rect x="2.5" y="5" width="11" height="8.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="11" y="11" width="10.5" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.9"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  min: '<path d="M5 18h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  help: '<path d="M9 9.2a3 3 0 1 1 4.3 2.7c-.9.5-1.3 1-1.3 2.1M12 17.6v.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  chevL: '<path d="M14.5 6L8.5 12l6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  chevR: '<path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  chevD: '<path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  chevU: '<path d="M6 14.5l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
};
SHAPES.k_tool = SHAPES.k_driver;

export function icon(name, cls = '') {
  const key = SHAPES[name] ? name : 'hex';
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', `i i-${key} ${cls}`.trim());
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('fill', 'currentColor');
  s.innerHTML = SHAPES[key];
  return s;
}

// Resolve the best realistic icon name for any 3D node definition ({ id, kind }).
export function nodeIconName(def) {
  if (!def) return 'hex';
  const byId = {
    hardware: 'laptop', memory: 'ram', os: 'kernel', browser: 'browser',
    code: 'box', ai: 'atom', security: 'shield', 'router-net': 'router', cloud: 'globe',
    electricity: 'binary', encoding: 'layers', cpu: 'cpu', gpu: 'gpu', bios: 'bios', io: 'input',
    'cpu-cache': 'cpu', 'ram-desk': 'ram', 'ssd-warehouse': 'ssd', 'files-tree': 'tree', 'cloud-drive': 'k_cloud',
    'wifi-cable': 'net', 'home-router': 'router', packets: 'queue', 'dns-book': 'dns', 'isp-sea': 'edge',
    'cdn-edge': 'cdn', balancer: 'balancer', 'web-server': 'server', database: 'db', datacenter: 'cloud',
    'url-http': 'globe', 'html-node': 'tree', 'css-node': 'layers', 'js-node': 'loop', 'webapp-node': 'atom', 'cookies-cache': 'ssd',
  };
  if (byId[def.id] && SHAPES[byId[def.id]]) return byId[def.id];
  if (SHAPES[def.kind]) return def.kind;
  return 'hex';
}
