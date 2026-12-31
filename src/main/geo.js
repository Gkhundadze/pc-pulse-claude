'use strict';
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

// Offline "whose address is this?" lookups over sorted ranges built by scripts/build-geo.mjs.
class Geo {
  constructor(dir) {
    this.labels = JSON.parse(fs.readFileSync(path.join(dir, 'labels.json'), 'utf8'));
    this.centers = JSON.parse(fs.readFileSync(path.join(dir, 'centers.json'), 'utf8'));
    this.names = JSON.parse(fs.readFileSync(path.join(dir, 'names.json'), 'utf8'));
    this.t = {
      asn4: table(path.join(dir, 'asn4.bin'), false), asn6: table(path.join(dir, 'asn6.bin'), true),
      cc4: table(path.join(dir, 'cc4.bin'), false), cc6: table(path.join(dir, 'cc6.bin'), true),
    };
    this.cache = new Map();
  }

  lookup(ip) {
    let r = this.cache.get(ip);
    if (r) return r;
    const v = net.isIP(ip);
    const key = v === 4 ? v4(ip) : v === 6 ? v6(ip) : null;
    if (key === null || isPrivate(ip)) r = { org: null, cc: null, local: true, wide: false };
    else {
      const org = this.find(v === 4 ? this.t.asn4 : this.t.asn6, key);
      const cc = this.find(v === 4 ? this.t.cc4 : this.t.cc6, key);
      r = { org: org ? prettyOrg(org) : null, cc, local: false, wide: WIDE.test(org ?? '') };
    }
    if (this.cache.size > 5000) this.cache.clear();
    this.cache.set(ip, r);
    return r;
  }

  countryName(cc, lang) { return this.names[lang][cc] ?? cc; }

  find(t, key) {
    let lo = 0, hi = t.start.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (t.start[mid] > key) hi = mid - 1;
      else if (t.end[mid] < key) lo = mid + 1;
      else return this.labels[t.id[mid]];
    }
    return null;
  }
}

function table(file, big) {
  const b = fs.readFileSync(file);
  const buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const w = big ? 8 : 4, n = b.byteLength / (2 * w + 4), Arr = big ? BigUint64Array : Uint32Array;
  return { start: new Arr(buf, 0, n), end: new Arr(buf, n * w, n), id: new Uint32Array(buf, 2 * n * w, n) };
}

const v4 = ip => ip.split('.').reduce((a, x) => a * 256 + Number(x), 0);

function v6(ip) {
  ip = ip.split('%')[0];
  const [head, tail] = ip.split('::');
  const h = head ? head.split(':') : [], t = tail ? tail.split(':') : [];
  const groups = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t];
  return groups.slice(0, 4).reduce((a, g) => (a << 16n) | BigInt(parseInt(g || '0', 16)), 0n);
}

function isPrivate(ip) {
  return /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|22[4-9]\.|23\d\.|255\.)/.test(ip) || /^(fe[89ab]|f[cd]|ff|::1$)/i.test(ip);
}

// "GOOGLE-CLOUD-PLATFORM, US" and "Google LLC" should both read as a name a person knows.
const KNOWN = [
  [/google|youtube/i, 'Google'], [/microsoft/i, 'Microsoft'], [/amazon|aws/i, 'Amazon'], [/cloudflare/i, 'Cloudflare'],
  [/akamai/i, 'Akamai'], [/fastly/i, 'Fastly'], [/facebook|meta platforms/i, 'Meta (Facebook)'], [/apple/i, 'Apple'], [/valve/i, 'Valve (Steam)'],
  [/telegram/i, 'Telegram'], [/zoom/i, 'Zoom'], [/discord/i, 'Discord'], [/anthropic/i, 'Anthropic'], [/github/i, 'GitHub'], [/netflix/i, 'Netflix'],
  [/^societe francaise du radiotelephone?\b|^sfr( s\.?a\.?)?$/i, 'SFR'], [/^orange (s\.?a\b|espagne|slovensko|polska|romania|belgium|moldova|business)|^orange$|^france telecom/i, 'Orange'], [/^bouygues tel/i, 'Bouygues'], [/^free( (mobile|pro))?( sas)?$|^proxad/i, 'Free'],
  [/^vodafone|cable and wireless/i, 'Vodafone'], [/arelion|telia (company|carrier)/i, 'Arelion'], [/^cogent comm/i, 'Cogent'], [/^level ?3 (comm|parent|carrier|lumen)|^lumen tech|centurylink/i, 'Lumen'], [/hurricane electric/i, 'Hurricane Electric'], [/^ntt (america|comm|global)/i, 'NTT'], [/seabone|sparkle/i, 'Sparkle'],
  [/spotify/i, 'Spotify'], [/twitch/i, 'Twitch'], [/tiktok|bytedance/i, 'TikTok'], [/oracle/i, 'Oracle'], [/digitalocean/i, 'DigitalOcean'], [/hetzner/i, 'Hetzner'], [/ovh/i, 'OVH'],
];
// Networks that span many countries: where the address is registered says nothing about where the router stands.
const WIDE = /^vodafone group|cable (and|&) wireless|arelion|telia (company|carrier)|^cogent comm|^level ?3 |^lumen tech|centurylink|^gtt|^ntt (america|comm|global)|sparkle|seabone|hurricane electric|^tata comm|telxius|zayo|pccw|^\W*(jsc ")?retn|liberty global|^orange s\.a|core-backbone|google|microsoft|amazon|akamai|cloudflare|fastly|facebook|meta platforms|apple|netflix/i;
function prettyOrg(s) {
  for (const [re, name] of KNOWN) if (re.test(s)) return name;
  return s.replace(/,?\s+(Inc|LLC|Ltd|Limited|Corp|Corporation|GmbH|S\.?A\.?|B\.?V\.?|Co|PLC|JSC|AS|AB|Pty)\.?(?=$|,|\s)/gi, '').replace(/[,\s.]+$/, '').slice(0, 34) || s;
}

module.exports = { Geo, isPrivate, prettyOrg };
