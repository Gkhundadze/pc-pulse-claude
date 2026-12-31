'use strict';
// Which Mac this is and what it is made of. Everything comes from what the computer says about itself; whatever it does not say,
// or says in a way not known here, ends as a simple laptop. Nothing in here may ever stop the app.

const IDS = { // models from the time before macOS carried the full name of the product, and a second opinion for the others
  air: { 13: 'MacBookAir10,1 Mac14,2 Mac15,12 Mac16,12', 15: 'Mac14,15 Mac15,13 Mac16,13' },
  pro: { 13: 'MacBookPro17,1 Mac14,7', 14: 'MacBookPro18,3 MacBookPro18,4 Mac14,5 Mac14,9 Mac15,3 Mac15,6 Mac15,8 Mac15,10 Mac16,1 Mac16,6 Mac16,8 Mac17,2', 16: 'MacBookPro18,1 MacBookPro18,2 Mac14,6 Mac14,10 Mac15,7 Mac15,9 Mac15,11 Mac16,5 Mac16,7' },
  imac: { 24: 'iMac21,1 iMac21,2 Mac15,4 Mac15,5 Mac16,2 Mac16,3' },
  mini: { 0: 'Macmini9,1 Mac14,3 Mac14,12 Mac16,10 Mac16,11' },
  studio: { 0: 'Mac13,1 Mac13,2 Mac14,13 Mac14,14 Mac15,14 Mac16,9' },
};
const NAMES = [['air', /^MacBook ?Air/i, 'MacBook Air'], ['pro', /^MacBook ?Pro/i, 'MacBook Pro'], ['imac', /^iMac/i, 'iMac'], ['mini', /^Mac ?mini/i, 'Mac mini'], ['studio', /^Mac ?Studio/i, 'Mac Studio']];

// The colours of the cases, with the numbers Apple gives them (macOS lists them for its own icons).
const NOTE = { 1: 'silver', 2: 'space', 3: 'gold', 7: 'midnight', 8: 'starlight', 9: 'black', 11: 'sky' };
const IMAC = { 1: 'silver', 3: 'yellow', 4: 'green', 5: 'blue', 6: 'pink', 7: 'purple', 8: 'orange' }, IMAC24 = { 6: 'silver', 9: 'yellow', 10: 'green', 11: 'blue', 12: 'pink', 13: 'purple', 14: 'orange' };
const FINISHES = ['starlight', 'midnight', 'silver', 'space', 'black', 'sky', 'gold', 'blue', 'green', 'pink', 'yellow', 'orange', 'purple'];

const text = v => (typeof v === 'string' ? v.trim() : ''), count = (v, most) => (Number.isInteger(v) && v >= 0 && v <= most ? v : null);

function formOf(id, product) {
  const name = NAMES.find(([, r]) => r.test(product)) ?? NAMES.find(([f]) => Object.values(IDS[f]).some(l => l.split(' ').includes(id))) ?? NAMES.find(([, r]) => r.test(id));
  if (!name) return null;
  const said = +product.match(/\((\d\d)-inch/)?.[1], known = Object.entries(IDS[name[0]]).find(([, l]) => l.split(' ').includes(id));
  return { form: name[0], name: name[2], size: said || +known?.[0] || null };
}

function colours(form, chip, gen, size) {
  if (form === 'air') return gen === 1 ? ['silver', 'space', 'gold'] : gen >= 4 ? ['sky', 'silver', 'starlight', 'midnight'] : ['starlight', 'midnight', 'silver', 'space'];
  if (form === 'pro') return gen >= 4 || (gen === 3 && / (Pro|Max)/.test(chip)) ? ['black', 'silver'] : ['silver', 'space'];
  if (form === 'imac') return ['silver', 'blue', 'green', 'pink', 'yellow', 'orange', 'purple'];
  if (form === 'mini' || form === 'studio') return ['silver'];
  return ['silver', 'space', 'starlight', 'midnight', 'black', 'sky', 'gold'];
}

// for every core, in the order macOS counts them: is it one of the efficient ones
function slowOnes(kinds, n, fast, calm) {
  const list = [...text(kinds)], sorts = [...new Set(list)], of = k => list.filter(x => x === k).length;
  if (list.length === n) {
    if (sorts.length === 1) return list.map(() => false);
    const quick = sorts.length === 2 && sorts.includes('E') ? sorts.find(k => k !== 'E') : sorts.filter(k => of(k) === fast).length === 1 ? sorts.find(k => of(k) === fast) : null;
    if (quick) return list.map(k => k !== quick);
  }
  return Array.from({ length: n }, (_, i) => i < calm); // the usual order
}

function describe(raw) {
  const r = raw && typeof raw === 'object' ? raw : {}, id = text(r.model), product = text(r.product), it = formOf(id, product);
  const chip = text(r.cpu).replace(/^Apple\s+/, '').replace(/\((R|TM)\)|CPU.*$|@.*$/gi, '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Apple', gen = +chip.match(/^M(\d+)/)?.[1] || 0;
  const form = it?.form ?? 'laptop', desk = ['imac', 'mini', 'studio'].includes(form), size = it?.size ?? null, big = / (Pro|Max|Ultra)/.test(chip);
  const all = count(r.cores, 256) || 8, fast = Math.min(all, count(r.fast, 256) || (count(r.calm, 256) ? all - r.calm : all)), calm = all - fast;
  const name = it?.name ?? (product.replace(/\s*\(.*$/, '').slice(0, 24) || 'Mac');
  const usual = { air: 0, laptop: 0, pro: size === 16 || big ? 2 : 1, imac: 1, mini: 1, studio: 2 }[form]; // when the sensors do not say how many
  const modern = form === 'air' ? gen !== 1 : form === 'pro' && size !== 13; // MagSafe and the notch came together
  const finishes = colours(form, chip, gen, size), code = count(r.housing, 99);
  const finish = form === 'imac' ? (code >= 9 || /^Mac16,/.test(id) ? IMAC24 : IMAC)[code] : desk ? 'silver' : NOTE[code];
  return {
    known: !!it, form, desk, name, size, title: `${name}${size && form !== 'imac' ? ` ${size}″` : ''}`.toUpperCase(), chip,
    fast, calm, slow: slowOnes(r.kinds, all, fast, calm), sorts: [/^super/i.test(r.levels?.[0]) ? 'SUPER' : 'FAST', !r.levels?.[1] || /^eff/i.test(r.levels[1]) ? 'EFFICIENT' : text(r.levels[1]).toUpperCase().slice(0, 14)],
    gpu: count(r.gpuCores, 256) || null, npu: / Ultra/.test(chip) ? 32 : 16, ram: r.ram > 0 ? Math.round(r.ram / 2 ** 30) : null,
    fans: form === 'air' ? 0 : Math.min(2, count(r.fans, 8) ?? usual), battery: form === 'laptop' ? r.chassis !== 'desktop' : !desk, magsafe: modern, notch: modern,
    finishes: finish && !finishes.includes(finish) ? [finish, ...finishes] : finishes, finish: finish ?? null, // null: the computer does not tell its colour
  };
}

// The name on the lid: one short line without anything invisible in it.
const lidName = v => [...text(v).replace(/[\p{C}\p{Z}]+/gu, ' ').trim()].slice(0, 18).join('');

module.exports = { describe, lidName, FINISHES };
