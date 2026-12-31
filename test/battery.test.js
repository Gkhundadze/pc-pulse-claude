// The battery: what it says on the board, the chill mode that comes with it, and no frames for nobody.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Chill } = require('../src/main/chill');
const { Energy } = require('../src/main/energy');
const { prettyOrg } = require('../src/main/geo');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('battery: its words and watts, with one decimal, in both languages', async () => {
  globalThis.document ??= { documentElement: {} };
  const i18n = await import('../src/renderer/i18n.js?battery');
  i18n.setPlatform('darwin'); i18n.setLang('ka');
  const t = i18n.T.energy;
  assert.equal(t.bat(63, t.charging), 'ბატარეა: 63%, იტენება');
  assert.deepEqual([t.w(14.36), t.w(4), t.w(-0.01)], ['14.4 ვტ', '4.0 ვტ', '0.0 ვტ']);
  i18n.setLang('en');
  const e = i18n.T.energy;
  assert.equal(e.bat(63, e.charging), 'Battery: 63%, charging');
  for (const k of ['charger', 'into', 'out', 'system', 'charging', 'drains', 'full', 'holds', 'mains']) assert.ok(t[k] && e[k] && t[k] !== e[k], k);
});

test('battery: from the charger, into the battery and to the system are three measured numbers', () => {
  const e = new Energy(), ac = { pct: 63, ac: true, charging: true }, tick = (power, battery, dt = 1) => e.add({ dt, power: { cpu: 1, gpu: 1, dram: 0, ...power }, battery, ports: { magsafe: true } }, []);
  let r = tick({ system: 14, charger: 19, cell: 5 }, ac);
  assert.deepEqual([r.charger, r.cell, r.system], [19, 5, 14]);
  r = tick({ system: 14, charger: 21, cell: 5 }, ac);
  assert.ok(r.charger > 19 && r.charger < 21); // calm, not jumping
  r = tick({ system: 12, charger: 0, cell: -12 }, { pct: 63, ac: false, charging: false });
  assert.equal(r.charger, null); assert.equal(r.cell, -12); // the plug is pulled: at once
  r = tick({ system: 12, charger: null, cell: null }, ac);
  assert.deepEqual([r.charger, r.cell], [null, null]); // not measured, not invented
  r = tick({ system: 12, charger: 12, cell: 0 }, null);
  assert.deepEqual([r.charger, r.cell, r.source], [null, null, 'mains']);
});

test('providers: short names for the French ones, and nobody else is renamed', () => {
  for (const [long, short] of [['Societe Francaise Du Radiotelephone - SFR SA', 'SFR'], ['SFR SA', 'SFR'], ['Orange S.A.', 'Orange'], ['Orange Business Services SA', 'Orange'], ['Bouygues Telecom SA', 'Bouygues'], ['Free SAS', 'Free'], ['Free Mobile SAS', 'Free'], ['Free Pro SAS', 'Free']]) assert.equal(prettyOrg(long), short);
  for (const s of ['SOCIETE REUNIONNAISE DU RADIOTELEPHONE SCS', 'Free Range Cloud Hosting Inc.', 'Free Software Foundation, Inc.', 'Orange County, Florida', 'OrangeHost', 'SFR Solucoes em Tecnologia da Informacao Ltda']) assert.ok(!['SFR', 'Orange', 'Bouygues', 'Free'].includes(prettyOrg(s)), s);
});

test('chill: comes with the battery, goes with the charger, and never changes what was chosen', () => {
  const on = { ac: false }, ac = { ac: true };
  for (const chosen of [false, true]) {
    const c = new Chill(chosen);
    assert.equal(c.plug(ac), false); assert.equal(c.on, chosen);
    assert.equal(c.plug(on), true); assert.equal(c.on, true); assert.equal(c.auto, !chosen);
    assert.equal(c.plug(on), false);
    assert.equal(c.toggle(), null); assert.equal(c.on, false); // the full picture on battery, only for now
    c.plug(ac); assert.equal(c.on, chosen); assert.equal(c.chosen, chosen);
    c.plug(on); assert.equal(c.on, true); // the wish is forgotten
    c.plug(ac); assert.equal(c.toggle(), !chosen); assert.equal(c.on, !chosen);
  }
  const d = new Chill(false);
  for (const none of [null, undefined, {}]) { assert.equal(d.plug(none), false); assert.equal(d.on, false); } // a computer without a battery
  assert.match(read('src/main/main.js'), /if \(MAC && chill\.plug\(m\.battery\)\)/);
  assert.match(read('src/renderer/app.js'), /eco \|\| state\.chill \? 30 : MAC && !stage\.flight && now - touched > ALONE \? 30 : 60/);
});

test('frames: none while nobody can see the window, and what was missed comes back in order', async () => {
  const { Frames } = await import('../src/renderer/frames.js');
  let run, drawn = 0, id = 0, got = null, seen;
  const doc = { hidden: false, addEventListener: (_, f) => { seen = f; } }, queue = new Map();
  const f = new Frames(doc, () => drawn++, { request: g => { queue.set(++id, g); return id; }, cancel: i => queue.delete(i), back: list => { got = list; } });
  run = () => { const [i, g] = [...queue][0] ?? []; if (g) { queue.delete(i); g(0); } };
  run(); run(); assert.equal(drawn, 2); assert.equal(queue.size, 1); assert.equal(f.keep(0), false);
  doc.hidden = true; seen();
  assert.equal(queue.size, 0); run(); assert.equal(drawn, 2); // nothing even waits
  for (let i = 0; i < 300; i++) assert.equal(f.keep(i), true);
  doc.hidden = false; seen(); seen();
  assert.equal(queue.size, 1); assert.equal(got.length, 240); assert.deepEqual([got[0], got.at(-1)], [60, 299]);
  run(); assert.equal(drawn, 3);
  doc.hidden = true; const h = new Frames(doc, () => {}, { request: () => assert.fail('started unseen'), cancel() {} }); assert.equal(h.id, null);
});
