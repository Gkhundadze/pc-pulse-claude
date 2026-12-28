// Compiles the C# collector with the compiler that ships inside Windows (.NET Framework 4).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const csc = path.join(process.env.WINDIR ?? 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');
if (!existsSync(csc)) throw new Error(`C# compiler not found: ${csc}`);
const out = path.join(root, 'build');
mkdirSync(out, { recursive: true });
const src = readdirSync(path.join(root, 'collector')).filter(f => f.endsWith('.cs')).map(f => path.join(root, 'collector', f));
execFileSync(csc, ['/nologo', '/target:exe', '/platform:x64', '/optimize+', '/warn:4', '/r:System.Drawing.dll', '/r:System.Core.dll', '/r:System.Management.dll',
  `/out:${path.join(out, 'pulse-collector.exe')}`, ...src], { stdio: 'inherit' });
console.log('collector ok');
