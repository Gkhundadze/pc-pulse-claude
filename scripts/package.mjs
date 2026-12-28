// Builds a standalone portable "Frontend Pulse 3D" folder + zip,
// bundling the full offline Frontend Academy docs & projects into resources/academy.
import { packager } from '@electron/packager';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const defaultAcademy = path.join(process.env.USERPROFILE ?? 'C:\\Users\\gkhun', 'Documents', 'GitHub', 'frontend-academy');
const academyDir = process.env.ACADEMY_DIR || defaultAcademy;

const stageAcademy = path.join(root, 'build', 'academy');
fs.rmSync(stageAcademy, { recursive: true, force: true });
if (fs.existsSync(path.join(academyDir, 'docs'))) {
  fs.mkdirSync(stageAcademy, { recursive: true });
  const filter = src => !/[\\/](node_modules|\.git|\.env)$/i.test(src);
  fs.cpSync(path.join(academyDir, 'docs'), path.join(stageAcademy, 'docs'), { recursive: true, filter });
  if (fs.existsSync(path.join(academyDir, 'projects'))) {
    fs.cpSync(path.join(academyDir, 'projects'), path.join(stageAcademy, 'projects'), { recursive: true, filter });
  }
  for (const f of ['index.html', 'favicon.ico']) {
    if (fs.existsSync(path.join(academyDir, f))) fs.copyFileSync(path.join(academyDir, f), path.join(stageAcademy, f));
  }
}

const keep = ['/package.json', '/src', '/src/main', '/dist', '/assets'];
const extraResource = fs.existsSync(stageAcademy) ? [stageAcademy] : [];
const [out] = await packager({
  dir: root, out: path.join(root, 'release'), name: 'Frontend Pulse 3D', platform: 'win32', arch: 'x64', overwrite: true, asar: true, prune: true,
  icon: path.join(root, 'assets', 'icon.ico'),
  extraResource,
  ignore: p => p !== '' && !keep.some(k => p === k || (p.startsWith(k + '/') && k !== '/src')),
  win32metadata: { FileDescription: 'Frontend Pulse 3D', ProductName: 'Frontend Pulse 3D', CompanyName: 'Frontend Academy' },
});
console.log(out);

const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const zip = path.join(root, 'release', `Frontend-Pulse-3D-${version}-win-x64-portable.zip`);
fs.rmSync(zip, { force: true });
execFileSync(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe'), ['-a', '-c', '-f', zip, '-C', path.dirname(out), path.basename(out)], { stdio: 'inherit' });
console.log(zip);
