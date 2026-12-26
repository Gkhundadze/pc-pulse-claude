// Builds a folder with "PC Pulse.exe" that runs without Node or a terminal, and a zip of it to give to others.
import { packager } from '@electron/packager';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const keep = ['/package.json', '/src', '/src/main', '/dist', '/assets'];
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
