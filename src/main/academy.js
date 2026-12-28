'use strict';
const { app, dialog, net, protocol } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// Must be called BEFORE app.whenReady()
function registerScheme() {
  protocol.registerSchemesAsPrivileged([{
    scheme: 'academy',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true },
  }]);
}

function isValidAcademy(dir) {
  return !!dir && fs.existsSync(path.join(dir, 'docs', 'assets', 'sidebar.js'));
}

function resolveAcademyDir(savedPath) {
  const candidates = [
    app.isPackaged ? path.join(process.resourcesPath, 'academy') : null,
    savedPath || null,
    process.env.ACADEMY_DIR || null,
    path.join(app.getPath('documents'), 'GitHub', 'frontend-academy'),
    'C:\\Users\\gkhun\\Documents\\GitHub\\frontend-academy',
  ];
  for (const c of candidates) if (isValidAcademy(c)) return path.resolve(c);
  return null;
}

// Injected when a lesson opens inside the 3D app's embedded drawer (?embed=1).
// Preserves 100% of lesson HTML, 111 interactive widgets, runnable sandboxes, audio tutors & 3D videos,
// while matching the dark 3D studio aesthetic and hiding the redundant outer sidebar.
const EMBED_SNIPPET = `
<script>
try { localStorage.setItem('theme', 'dark'); document.documentElement.setAttribute('data-theme', 'dark'); } catch (e) {}
</script>
<style id="fa-embed-style">
  .sidebar, .mobile-menu-toggle, .sidebar-overlay, .back-to-top { display: none !important; }
  .docs-container { display: block !important; }
  .main-content { margin-left: 0 !important; max-width: 100% !important; width: 100% !important; padding: 1.5rem 2rem 3.5rem !important; }
  .content-wrapper { max-width: 960px !important; margin: 0 auto !important; }
  html[data-theme="dark"], html[data-theme="dark"] body { background: #08121c !important; }
  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-thumb { background: #2d4e61; border-radius: 99px; }
  ::-webkit-scrollbar-track { background: transparent; }
</style>
<script>
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href]');
  if (!a) return;
  var href = a.getAttribute('href');
  if (!href || href.startsWith('#') || href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:')) return;
  if (href.includes('.html') && !href.includes('embed=1')) {
    var parts = href.split('#');
    var join = parts[0].includes('?') ? '&' : '?';
    a.setAttribute('href', parts[0] + join + 'embed=1' + (parts[1] ? '#' + parts[1] : ''));
  }
}, true);
window.addEventListener('load', function () {
  try {
    var file = location.pathname.split('/').pop();
    window.parent.postMessage({ type: 'academy-loaded', file: file, title: document.title, hash: location.hash }, '*');
  } catch (e) {}
});
</script>
`;

class AcademyBridge {
  constructor(getSavedPath, onPathChange) {
    this.getSavedPath = getSavedPath;
    this.onPathChange = onPathChange;
    this.dir = resolveAcademyDir(getSavedPath());
  }

  info() {
    return { available: !!this.dir, dir: this.dir };
  }

  async pickDir(win) {
    const res = await dialog.showOpenDialog(win, {
      title: 'Select frontend-academy folder',
      properties: ['openDirectory'],
      defaultPath: this.dir || app.getPath('documents'),
    });
    if (res.canceled || !res.filePaths[0]) return this.info();
    const chosen = res.filePaths[0];
    if (!isValidAcademy(chosen)) return { ...this.info(), error: 'invalid' };
    this.dir = path.resolve(chosen);
    this.onPathChange(this.dir);
    return this.info();
  }

  install() {
    protocol.handle('academy', async request => {
      if (!this.dir) {
        return new Response('Frontend Academy folder is not connected.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      }
      const url = new URL(request.url);
      const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
      const full = path.resolve(this.dir, rel);
      const rootWithSep = this.dir.endsWith(path.sep) ? this.dir : this.dir + path.sep;
      if (full !== this.dir && !full.startsWith(rootWithSep)) {
        return new Response('Forbidden', { status: 403 });
      }
      if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        return new Response('Not found', { status: 404 });
      }
      if (url.searchParams.get('embed') === '1' && /\.html?$/i.test(full)) {
        let html = fs.readFileSync(full, 'utf8');
        // Strip external CDN Prism tags so offline classroom rendering never stalls on network timeout
        html = html.replace(/<link[^>]+cdnjs\.cloudflare\.com[^>]*>/gi, '');
        html = html.replace(/<script[^>]+cdnjs\.cloudflare\.com[^>]*><\/script>/gi, '');
        const idx = html.search(/<\/head>/i);
        html = idx >= 0 ? html.slice(0, idx) + EMBED_SNIPPET + html.slice(idx) : EMBED_SNIPPET + html;
        return new Response(html, {
          status: 200,
          headers: {
            'content-type': 'text/html; charset=utf-8',
            'access-control-allow-origin': '*',
          },
        });
      }
      return net.fetch(pathToFileURL(full).toString(), { headers: request.headers });
    });
  }
}

module.exports = { AcademyBridge, registerScheme, resolveAcademyDir };
