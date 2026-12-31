// The ready-made app, which runs without Node or a terminal.
// On a Mac: "PC Pulse.app" for Apple chips. Elsewhere: a folder with "PC Pulse.exe" and a zip of it to give to others.
import { packager } from '@electron/packager';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const keep = ['/package.json', '/src', '/src/main', '/dist', '/assets'];

async function windows() {
  const [out] = await packager({
    dir: root, out: path.join(root, 'release'), name: 'PC Pulse', platform: 'win32', arch: 'x64', overwrite: true, asar: true, prune: true,
    icon: path.join(root, 'assets', 'icon.ico'),
    extraResource: [path.join(root, 'build', 'pulse-collector.exe'), path.join(root, 'build', 'geo')],
    ignore: p => p !== '' && !keep.some(k => p === k || (p.startsWith(k + '/') && k !== '/src')),
    win32metadata: { FileDescription: 'PC Pulse', ProductName: 'PC Pulse', CompanyName: 'PC Pulse' },
  });
  console.log(out);

  fs.copyFileSync(path.join(root, 'scripts', 'portable.txt'), path.join(out, 'README.txt'));
  const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const zip = path.join(root, 'release', `PC-Pulse-${version}-win-x64-portable.zip`);
  fs.rmSync(zip, { force: true });
  execFileSync(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe'), ['-a', '-c', '-f', zip, '-C', path.dirname(out), path.basename(out)], { stdio: 'inherit' });
  console.log(zip);
}

async function mac() {
  const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: ['ignore', 'ignore', 'inherit'] });
  // Electron is taken from node_modules, so nothing is downloaded. Without the marks macOS puts on files, or codesign refuses them.
  const base = JSON.parse(fs.readFileSync(path.join(root, 'node_modules', 'electron', 'package.json'), 'utf8')).version;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-pulse-'));
  let out;
  try {
    const zipOpts = {};
    if (process.arch === 'arm64') {
      run('/usr/bin/ditto', '-c', '-k', '--norsrc', '--noextattr', path.join(root, 'node_modules', 'electron', 'dist'), path.join(tmp, `electron-v${base}-darwin-arm64.zip`));
      zipOpts.electronZipDir = tmp;
    }
    [out] = await packager({
      dir: root, out: path.join(root, 'release'), name: 'PC Pulse', platform: 'darwin', arch: 'arm64', electronVersion: base, ...zipOpts, overwrite: true, asar: true, prune: true,
      icon: path.join(root, 'scripts', 'icon.icns'), appBundleId: 'app.pcpulse.mac', appCategoryType: 'public.app-category.utilities', extendInfo: { LSMinimumSystemVersion: '14.0' },
      extraResource: [path.join(root, 'build', 'pulse-collector'), path.join(root, 'build', 'geo')],
      ignore: p => p === '/assets/icon.ico' || (p !== '' && !keep.some(k => p === k || (p.startsWith(k + '/') && k !== '/src'))),
    });
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  const app = path.join(out, 'PC Pulse.app');
  run('/usr/bin/xattr', '-cr', app);

  // Electron announces a camera, a microphone and more for any app made with it. This one needs none of them and must not be able to ask.
  const plist = path.join(app, 'Contents', 'Info.plist'), info = JSON.parse(execFileSync('/usr/bin/plutil', ['-convert', 'json', '-o', '-', plist], { encoding: 'utf8' }));
  for (const key of Object.keys(info)) if (key.endsWith('UsageDescription') || key === 'NSAppTransportSecurity') run('/usr/bin/plutil', '-remove', key, plist);

  // Signed without a developer account, which is enough on this Mac: the collector first, then everything around it.
  run('/usr/bin/codesign', '--force', '--sign', '-', path.join(app, 'Contents', 'Resources', 'pulse-collector'));
  run('/usr/bin/codesign', '--force', '--deep', '--sign', '-', app);
  run('/usr/bin/codesign', '--verify', '--deep', '--strict', app);
  console.log(app);

  const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const zip = path.join(root, 'release', `PC-Pulse-${version}-mac-arm64.zip`);
  fs.rmSync(zip, { force: true });
  run('/usr/bin/ditto', '-c', '-k', '--sequesterRsrc', '--keepParent', app, zip);
  console.log(zip);
}

await (process.platform === 'darwin' ? mac() : windows());
