// Packs offline IP -> country / company tables into small binaries,
// so the app never has to ask an online service who an address belongs to.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'build', 'geo');
fs.mkdirSync(out, { recursive: true });
const db = (pkg, file) => path.join(root, 'node_modules', '@ip-location-db', pkg, file);

function rows(file) {
  const res = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line) continue;
    const a = line.indexOf(','), b = line.indexOf(',', a + 1);
    res.push([line.slice(0, a), line.slice(a + 1, b), line.slice(b + 1).trim()]);
  }
  return res;
}

const labels = [];
const labelIds = new Map();
const labelId = s => {
  if (!labelIds.has(s)) { labelIds.set(s, labels.length); labels.push(s); }
  return labelIds.get(s);
};
const asnName = rest => rest.slice(rest.indexOf(',') + 1).replace(/^"|"$/g, '').replaceAll('""', '"');

function pack(name, file, v6, label) {
  const r = rows(file);
  const Arr = v6 ? BigUint64Array : Uint32Array;
  const conv = v6 ? s => BigInt(s) >> 64n : Number; // the upper half of an IPv6 address is enough
  const start = new Arr(r.length), end = new Arr(r.length), id = new Uint32Array(r.length);
  r.forEach(([s, e, rest], i) => { start[i] = conv(s); end[i] = conv(e); id[i] = labelId(label(rest)); });
  fs.writeFileSync(path.join(out, name), Buffer.concat([start, end, id].map(t => Buffer.from(t.buffer))));
  return r.length;
}

const n = {
  asn4: pack('asn4.bin', db('asn', 'asn-ipv4-num.csv'), false, asnName),
  asn6: pack('asn6.bin', db('asn', 'asn-ipv6-num.csv'), true, asnName),
  cc4: pack('cc4.bin', db('geo-whois-asn-country', 'geo-whois-asn-country-ipv4-num.csv'), false, s => s),
  cc6: pack('cc6.bin', db('geo-whois-asn-country', 'geo-whois-asn-country-ipv6-num.csv'), true, s => s),
};
fs.writeFileSync(path.join(out, 'labels.json'), JSON.stringify(labels));

// country -> [lat, lon]
const centers = {};
for (const c of require('world-countries')) centers[c.cca2] = c.latlng;
fs.writeFileSync(path.join(out, 'centers.json'), JSON.stringify(centers));

// country names: Electron's own ICU data has no Georgian region names, Node's does
const names = {};
for (const lang of ['ka', 'en']) {
  const dn = new Intl.DisplayNames([lang], { type: 'region' });
  names[lang] = Object.fromEntries(Object.keys(centers).map(cc => [cc, dn.of(cc)]));
}
Object.assign(names.ka, { US: 'აშშ', GB: 'დიდი ბრიტანეთი' });
fs.writeFileSync(path.join(out, 'names.json'), JSON.stringify(names));

console.log('geo ok', n, 'labels', labels.length);
