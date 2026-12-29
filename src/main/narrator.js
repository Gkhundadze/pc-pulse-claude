'use strict';
// Says in plain words what the numbers mean. Every sentence exists in both languages,
// so switching the language also translates what has already been said.
const KB = 1024, MB = KB * KB, GB = MB * KB;
const UNITS = { ka: ['ბ', 'კბ', 'მბ', 'გბ'], en: ['B', 'KB', 'MB', 'GB'] };

function bytes(n, lang) {
  const u = UNITS[lang];
  if (n >= GB) return `${(n / GB).toFixed(1)} ${u[3]}`;
  if (n >= MB) return `${(n / MB).toFixed(1)} ${u[2]}`;
  if (n >= KB) return `${Math.round(n / KB)} ${u[1]}`;
  return `${Math.round(n)} ${u[0]}`;
}
const say2 = f => ({ ka: f('ka'), en: f('en') });

class Narrator {
  constructor() {
    this.known = null;       // programs seen so far
    this.servers = null;     // app|org seen so far
    this.cool = new Map();   // event key -> tick when it may repeat
    this.tick = 0;
    this.id = 0;
    this.cpu = null;
    this.ac = null;
    this.lan = null;
    this.fg = null;
    this.queue = [];
  }

  story(s, countryName) {
    this.tick++;
    const say = (key, wait, weight, e) => {
      if ((this.cool.get(key) ?? 0) > this.tick) return;
      this.cool.set(key, this.tick + wait);
      this.queue.push({ id: ++this.id, at: Date.now(), tick: this.tick, weight, tone: 'info', ...e });
    };

    const all = [...s.groups.values()];
    const shown = all.filter(g => g.kindId !== 'system' && !g.back); // what works in the background was neither opened nor closed
    if (this.known) {
      const now = new Map(shown.map(g => [g.id, g]));
      for (const g of shown) if (!this.known.has(g.id)) say(`open:${g.id}`, 20, 9, { type: 'open', app: g.id, title: g.name, text: say2(l => `${l === 'ka' ? 'გაიხსნა.' : 'Opened.'} ${g.about[l]}`) });
      for (const [id, [name, n]] of this.known) {
        if (!now.has(id)) say(`close:${id}`, 20, 9, { type: 'close', app: id, title: name, text: s.left?.has(id) ? { ka: 'დაიხურა. რაც მისგან ფონურად დარჩა, ახლა macOS-ში ითვლება.', en: 'Closed. What it left in the background now counts as macOS.' } : { ka: 'დაიხურა და მეხსიერება გაათავისუფლა.', en: 'Closed and gave its memory back.' } });
        else if (now.get(id).pids.length > n) say(`more:${id}`, 45, 2, { type: 'open', app: id, title: name, text: { ka: 'გაუშვა დამხმარე პროცესი. ასე ერთი საქმე სხვას არ აფერხებს.', en: 'Started a helper process, so one job does not hold up another.' } });
      }
    }
    this.known = new Map(shown.map(g => [g.id, [g.name, g.pids.length]]));

    const seen = new Set();
    for (const g of all) for (const h of g.hosts.values()) {
      if (h.local || !h.org) continue;
      const key = `${g.id}|${h.org}`;
      seen.add(key);
      if (this.servers && !this.servers.has(key)) say(`srv:${key}`, 300, 3, { type: 'net', app: g.id, title: g.name, text: say2(l => (l === 'ka' ? `დაუკავშირდა ახალ სერვერს: ${h.org}.` : `Connected to a new server: ${h.org}.`)) });
    }
    this.servers = this.servers ? new Set([...this.servers, ...seen]) : seen;
    if (this.servers.size > 4000) this.servers = seen;

    for (const a of s.apps) {
      if (a.id === 'self') continue;
      const h = a.hosts.find(x => !x.local);
      const from = l => (h ? `: ${h.org}${h.cc && h.known ? `, ${countryName(h.cc, l)}` : ''}.` : '.');
      const ev = (key, wait, weight, type, f) => say(`${key}:${a.id}`, wait, weight, { type, app: a.id, title: a.name, text: say2(f) });
      if (a.fg && this.fg !== a.id) { if (this.fg !== null) ev('fg', 25, 4, 'input', l => (l === 'ka' ? 'ახლა ამას იყენებ: კომპიუტერი ჯერ მას ემსახურება.' : 'You are using this now, so it is served first.')); this.fg = a.id; }
      if (a.down > 60 * KB) ev('down', 40, a.down > MB ? 7 : 4, 'down', l => (l === 'ka' ? (h ? 'იწერს' : 'იწერს ინტერნეტიდან') : 'Downloading') + from(l));
      if (a.up > 40 * KB) ev('up', 40, a.up > MB ? 7 : 4, 'up', l => (l === 'ka' ? (h ? 'აგზავნის' : 'აგზავნის ინტერნეტში') : 'Sending') + from(l));
      if (a.call) ev('call', 240, 9, 'live', l => (l === 'ka' ? 'ცოცხალი ზარი მიმდინარეობს.' : 'A live call is going on.'));
      else if (a.live > 3 * KB) ev('live', 120, 6, 'live', l => (l === 'ka' ? 'ცოცხალი კავშირია: ხმა, ვიდეოზარი ან ონლაინ თამაში.' : 'A live connection: voice, a video call or an online game.'));
      if (a.cpu > 4) ev('cpu', 60, a.cpu > 15 ? 6 : 3, 'cpu', l => (a.id === 'searchindexer'
        ? (l === 'ka' ? 'ფაილების სიას აახლებს. ეს ნორმალურია და თავისით დასრულდება.' : 'Updating its list of files. This is normal and will finish on its own.')
        : l === 'ka' ? `ითვლის: პროცესორის ${Math.round(a.cpu)}% მას მიაქვს.` : `Computing: it takes ${Math.round(a.cpu)}% of the processor.`));
      if (a.gpu > 12) ev('gpu', 90, 4, 'gpu', l => (l === 'ka' ? `${s.host?.os === 'mac' ? 'ვიდეოპროცესორს' : 'ვიდეობარათს'} იყენებს (${Math.round(a.gpu)}%), რომ სურათი დახატოს.` : `Uses the graphics ${s.host?.os === 'mac' ? 'processor' : 'card'} (${Math.round(a.gpu)}%) to draw its picture.`));
      if (a.read > 2 * MB) ev('read', 50, 3, 'read', l => (a.id === 'msmpeng' ? (l === 'ka' ? 'ფაილებს კითხულობს და ვირუსებზე ამოწმებს.' : 'Reading files and checking them for viruses.') : l === 'ka' ? `ფაილებს კითხულობს დისკიდან, ${bytes(a.read, l)} წამში.` : `Reading files from the disk, ${bytes(a.read, l)} per second.`));
      if (a.write > 2 * MB) ev('write', 50, 3, 'write', l => (l === 'ka' ? `ფაილებს ინახავს დისკზე, ${bytes(a.write, l)} წამში.` : `Saving files to the disk, ${bytes(a.write, l)} per second.`));
      if (a.ramDelta > 25 * MB) ev('ram+', 60, 3, 'ram', l => (l === 'ka' ? `მეტი მეხსიერება აიღო. ახლა ${bytes(a.ram, l)} უკავია.` : `Took more memory. It now holds ${bytes(a.ram, l)}.`));
      if (a.ramDelta < -40 * MB) ev('ram-', 60, 3, 'ram', l => (l === 'ka' ? `მეხსიერება გაათავისუფლა. დარჩა ${bytes(a.ram, l)}.` : `Gave memory back. It keeps ${bytes(a.ram, l)}.`));
    }

    if (s.battery) {
      const { ac, pct } = s.battery;
      if (this.ac !== null && this.ac !== ac) say('ac', 3, 9, { type: 'power', title: ac ? { ka: 'დამტენი შეერთდა', en: 'Charger connected' } : { ka: 'დამტენი გამოირთო', en: 'Charger disconnected' }, text: ac ? { ka: 'ბატარეა იტენება.', en: 'The battery is charging.' } : { ka: `ახლა ბატარეაზე მუშაობს, დარჩა ${pct}%.`, en: `Running on battery, ${pct}% left.` } });
      this.ac = ac;
    }
    const lan = s.net.cards.some(c => c.kind === 'cable' && c.on);
    if (this.lan !== null && this.lan !== lan) say('lan', 3, 9, { type: 'net', title: lan ? { ka: 'ქსელის კაბელი შეერთდა', en: 'Network cable plugged in' } : { ka: 'ქსელის კაბელი გამოძვრა', en: 'Network cable unplugged' }, text: lan ? { ka: 'მონაცემები ახლა კაბელითაც მოძრაობს.', en: 'Data can now travel through the cable.' } : { ka: 'ახლა კავშირი მხოლოდ Wi-Fi-ს შეუძლია.', en: 'Only Wi-Fi can connect now.' } });
    this.lan = lan;

    // one sentence at a time, the most important first; stale ones are dropped
    this.queue = this.queue.filter(e => this.tick - e.tick < 8).sort((a, b) => b.weight - a.weight);
    if (this.cool.size > 3000) for (const [k, v] of this.cool) if (v < this.tick) this.cool.delete(k);
    return this.tick % 3 === 1 || this.queue[0]?.weight >= 9 ? this.queue.splice(0, 1) : [];
  }

  // Things that stay true for a while. They hang in one place until they are over.
  notes(s) {
    const list = [], note = (key, type, title, text) => list.push({ key, type, title, text });
    if (s.host?.os === 'mac') { // a Mac fills its memory on purpose; only the pressure tells whether there is too little of it
      if (s.mem.pressure === 'warn') note('mem', 'ram', { ka: 'მეხსიერებას უჭირს:', en: 'Memory is under pressure:' }, { ka: 'macOS ადგილს ათავისუფლებს', en: 'macOS is making room' });
      if (s.mem.pressure === 'critical') note('mem', 'ram', { ka: 'მეხსიერება აღარ ჰყოფნის,', en: 'There is not enough memory,' }, { ka: 'ამიტომ დისკს იყენებს', en: 'so the disk is used instead' });
    } else if (s.mem.used / s.mem.total > 0.9) note('mem', 'ram', { ka: 'მეხსიერება ივსება', en: 'Memory is filling up' }, { ka: '', en: '' });
    if (s.gpu?.temp > 84) note('gputemp', 'gpu', { ka: `ვიდეობარათი ცხელია: ${s.gpu.temp}°C`, en: `The graphics card is hot: ${s.gpu.temp}°C` }, { ka: '', en: '' });
    for (const d of s.disk.drives) if (d.free / d.total < 0.1) note(`space:${d.name}`, 'disk', { ka: `დისკი ${d.name.replace(':', '')} ივსება,`, en: `Drive ${d.name.replace(':', '')} is filling up,` }, say2(l => (l === 'ka' ? `დარჩა ${bytes(d.free, l)}` : `${bytes(d.free, l)} left`)));
    return list.slice(0, 3);
  }

  health(s) {
    this.cpu = this.cpu === null ? s.cpu.total : this.cpu * 0.7 + s.cpu.total * 0.3;
    const cpu = this.cpu, mem = s.mem.used / s.mem.total * 100, gpu = s.gpu?.util ?? 0;
    const top = [...s.groups.values()].filter(a => a.id !== 'self').sort((a, b) => b.cpu - a.cpu)[0];
    const who = l => (top && top.cpu > 3 ? (l === 'ka' ? ` ყველაზე მეტს ახლა ${top.name.ka} მუშაობს.` : ` ${top.name.en} is working the hardest right now.`) : '');
    const r = (level, ka, en, tka, ten) => ({ level, title: { ka, en }, text: { ka: tka, en: ten } });
    if (cpu > 85) return r('hot', 'კომპიუტერი ბოლომდეა დატვირთული', 'The computer is at full load', `ამიტომ შეიძლება შენელდეს.${who('ka')}`, `It may feel slow.${who('en')}`);
    if (s.host?.os === 'mac') {
      if (s.mem.pressure === 'critical') return r('hot', 'მეხსიერება აღარ ჰყოფნის', 'There is not enough memory', 'ზედმეტი პროგრამების დახურვა დაეხმარება.', 'Closing programs you do not need will help.');
    } else if (mem > 92) return r('hot', 'მეხსიერება თითქმის სავსეა', 'Memory is almost full', 'ზედმეტი პროგრამების დახურვა დაეხმარება.', 'Closing programs you do not need will help.');
    if (cpu > 45 || gpu > 80) return r('busy', 'კომპიუტერი აქტიურად მუშაობს', 'The computer is busy', `დატვირთულია, მაგრამ უმკლავდება.${who('ka')}`, `Working hard, but coping.${who('en')}`);
    if (cpu > 18) return r('calm', 'კომპიუტერი ჩვეულ რიტმშია', 'The computer is in its usual rhythm', `ძალების დიდი ნაწილი თავისუფალია.${who('ka')}`, `Most of its power is free.${who('en')}`);
    return r('calm', 'კომპიუტერი მშვიდადაა', 'The computer is calm', `თითქმის ისვენებს.${who('ka')}`, `Almost resting.${who('en')}`);
  }
}

module.exports = { Narrator, bytes };
