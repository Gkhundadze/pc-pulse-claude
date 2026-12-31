// Compiles the collector for this computer: C# on Windows with the compiler that ships inside it (.NET Framework 4), Swift on a Mac.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'build');
const files = (dir, ext) => readdirSync(path.join(root, dir)).filter(f => f.endsWith(ext)).map(f => path.join(root, dir, f));

function windows() {
  const csc = path.join(process.env.WINDIR ?? 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');
  if (!existsSync(csc)) throw new Error(`C# compiler not found: ${csc}`);
  execFileSync(csc, ['/nologo', '/target:exe', '/platform:x64', '/optimize+', '/warn:4', '/r:System.Drawing.dll', '/r:System.Core.dll', '/r:System.Management.dll',
    `/out:${path.join(out, 'pulse-collector.exe')}`, ...files('collector', '.cs')], { stdio: 'inherit' });
}

// An installation of the Command Line Tools can lose some headers, and without these four nothing that uses AppKit compiles.
// The collector needs nothing from them, so the compiler is shown empty ones instead. The tools themselves are not touched;
// installing them again brings the real files back.
const FRAGILE = ['IOKit.framework/Versions/A/Headers/IODataQueueClient.h', 'IOKit.framework/Versions/A/Headers/hidsystem/IOHIDParameter.h',
  'CoreServices.framework/Versions/A/Frameworks/LaunchServices.framework/Versions/A/Headers/UTCoreTypes.h', 'UniformTypeIdentifiers.framework/Versions/A/Headers/UTCoreTypes.h'];
function patch(sdk) {
  const missing = FRAGILE.map(f => path.join(sdk, 'System/Library/Frameworks', f)).filter(f => !existsSync(f));
  if (!missing.length) return [];
  console.warn(`The Command Line Tools lack ${missing.length} headers, building without them.`);
  const empty = path.join(out, 'empty.h'), overlay = path.join(out, 'sdk-overlay.json');
  writeFileSync(empty, '');
  const names = missing.flatMap(f => [f, f.replaceAll('/Versions/A/', '/Versions/Current/'), f.replaceAll('/Versions/A/', '/')]); // a framework is entered through its links
  writeFileSync(overlay, JSON.stringify({ version: 0, roots: names.map(f => ({ name: f, type: 'file', 'external-contents': empty })) }));
  return ['-vfsoverlay', overlay];
}

function mac() {
  const sdk = realpathSync(execFileSync('xcrun', ['--show-sdk-path'], { encoding: 'utf8' }).trim());
  const flags = ['-sdk', sdk, ...patch(sdk), '-O', '-swift-version', '5', '-import-objc-header', path.join(root, 'collector-mac', 'Bridge.h'), '-lIOReport', ...files('collector-mac', '.swift')];
  if (process.arch === 'arm64') {
    execFileSync('xcrun', ['swiftc', ...flags, '-target', 'arm64-apple-macosx14.0', '-o', path.join(out, 'pulse-collector')], { stdio: 'inherit' });
  } else {
    const arm = path.join(out, 'pulse-collector-arm64'), x64 = path.join(out, 'pulse-collector-x64');
    execFileSync('xcrun', ['swiftc', ...flags, '-target', 'arm64-apple-macosx14.0', '-o', arm], { stdio: 'inherit' });
    execFileSync('xcrun', ['swiftc', ...flags, '-target', 'x86_64-apple-macosx14.0', '-o', x64], { stdio: 'inherit' });
    execFileSync('/usr/bin/lipo', ['-create', '-output', path.join(out, 'pulse-collector'), arm, x64], { stdio: 'inherit' });
  }
}

const build = { win32: windows, darwin: mac }[process.platform];
if (!build) throw new Error(`No collector for ${process.platform}`);
mkdirSync(out, { recursive: true });
build();
console.log('collector ok');
