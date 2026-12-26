// Every word on the screen, in both languages. Program descriptions live in src/main/catalog.js.
const KB = 1024, MB = KB * KB, GB = MB * KB;
const units = u => {
  const bytes = n => (n >= GB ? `${(n / GB).toFixed(1)} ${u[3]}` : n >= MB ? `${(n / MB).toFixed(n >= 100 * MB ? 0 : 1)} ${u[2]}` : n >= KB ? `${Math.round(n / KB)} ${u[1]}` : `${Math.round(n)} ${u[0]}`);
  return { bytes, rate: n => `${bytes(n)}/${u[4]}` };
};
const pct = n => `${n > 0 && n < 1 ? '<1' : Math.round(n)}%`;

const ka = {
  ...units(['ბ', 'კბ', 'მბ', 'გბ', 'წმ']), pct,
  wait: ['ვუსმენ კომპიუტერს', 'პირველი მონაცემები მოდის.'], failed: 'სცენა ვერ ჩაიტვირთა',
  flows: { down: 'ინტერნეტიდან მოდის', up: 'ინტერნეტში მიდის', read: 'ფაილი იკითხება', write: 'ფაილი ინახება', cpu: 'პროცესორი ითვლის', gpu: 'ვიდეობარათი ხატავს', ram: 'მეხსიერება იცვლება', input: 'შენ მართავ', live: 'ცოცხალი ზარი, თამაში' },
  legend: 'რა მოძრაობს', figures: 'ვინ მუშაობს', power: v => `ძალის ${v}`, none: 'არ ჩანს', inputOn: 'აქტიურია', inputOff: 'პაუზა', calmRam: 'უცვლელია',
  kinds: { browser: 'ბრაუზერი', chat: 'მიმოწერა და ზარები', game: 'თამაში', dev: 'პროგრამირება', media: 'მუსიკა და ვიდეო', security: 'უსაფრთხოება', system: 'Windows', cloud: 'ღრუბელი', office: 'დოკუმენტები', driver: 'დრაივერი', tool: 'ხელსაწყო', ai: 'ხელოვნური ინტელექტი', app: 'სხვა პროგრამა', self: 'ეს აპლიკაცია' },
  stars: n => `ვარსკვლავები: ${n} პროცესი`,
  exactOn: 'პროგრამების ტრაფიკი ზუსტია: ყოველი პაკეტი ითვლება.', exactOff: 'რომელ პროგრამას რამდენი ტრაფიკი მიაქვს, დაახლოებითია. საერთო ციფრები ზუსტია.',
  exactBtn: { on: 'ზუსტი რეჟიმის გამორთვა', off: 'ზუსტი რეჟიმის ჩართვა', starting: 'ველოდები ნებართვას…' },
  now: 'ვინ რას აკეთებს', news: 'ბოლო ამბები', ispTag: n => (n ? `პროვაიდერი: ${n}` : 'პროვაიდერი'), ms: v => `${v < 10 ? v.toFixed(1) : Math.round(v)} მწმ`,
  from: { down: 'იწერს', up: 'აგზავნის' },
  doing: { down: 'იწერს ინტერნეტიდან', up: 'აგზავნის ინტერნეტში', read: 'ფაილებს კითხულობს', write: 'ფაილებს ინახავს', cpu: 'ითვლის', gpu: 'ეკრანზე ხატავს', ram: 'მეხსიერებას ცვლის' }, idleSay: 'ელოდება', ago: n => (n ? `${n} წამის წინ` : 'ახლა'),
  metrics: { cpu: 'პროცესორი', ram: 'მეხსიერება', gpu: 'ვიდეობარათი', disk: 'დისკი', net: 'ინტერნეტი' },
  cpuSay: v => (v < 18 ? 'თითქმის ისვენებს' : v < 45 ? 'მშვიდად მუშაობს' : v < 80 ? 'ბევრს ითვლის' : 'მაქსიმუმთანაა'),
  screen: v => (v > 80 ? 'მაქსიმუმთანაა' : v > 45 ? 'აქტიურია' : v > 18 ? 'ჩვეული რიტმი' : 'მშვიდადაა'), load: 'დატვირთვა',
  ramSay: (a, b) => `დაკავებულია ${a}, სულ ${b}`, temp: v => `${v}°C, ${v < 60 ? 'გრილია' : v < 80 ? 'თბილია' : 'ცხელია'}`, notFound: 'ვერ ვიპოვე',
  diskSay: (r, w) => `კითხვა ${r}, წერა ${w}`, link: { wifi: 'Wi-Fi', cable: 'კაბელი', vpn: 'VPN' }, packets: n => `${n} პაკეტი/წმ`, offline: 'ქსელი არ არის',
  act: { down: v => `იწერს ${v}`, up: v => `აგზავნის ${v}`, read: v => `კითხულობს ${v}`, write: v => `ინახავს ${v}`, cpu: v => `ითვლის, ${v}`, gpu: v => `ხატავს, ${v}`, ram: v => `მეხსიერება ${v}` }, idle: 'ელოდება',
  cap: { down: 'იღებს მონაცემებს', up: 'აგზავნის მონაცემებს', read: 'კითხულობს ფაილებს', write: 'ინახავს ფაილებს', cpu: 'ითვლის', gpu: 'ხატავს ეკრანზე', ram: v => (v > 0 ? 'იღებს მეხსიერებას' : 'აბრუნებს მეხსიერებას'), live: 'ცოცხალი კავშირი', input: 'შენ მართავ' },
  parts: {
    cpu: ['პროცესორი', n => `კომპიუტერის ტვინი: ყველა ბრძანებას ის ასრულებს. დაფაზე აღმართული ${n} სვეტი მისი ნაკადებია. რაც უფრო მაღალია სვეტი, მით მეტს მუშაობს.`],
    ram: ['მეხსიერება', () => 'სამუშაო მაგიდა: აქ დევს ყველაფერი, რაც ახლა გახსნილი გაქვს. კომპიუტერის გამორთვისას მაგიდა სუფთავდება. ანთებული უჯრები დაკავებული ადგილია.'],
    gpu: ['ვიდეობარათი', () => 'მხატვარი: ხატავს ყველაფერს, რასაც ეკრანზე ხედავ. ნახატზე ვენტილატორი მით უფრო სწრაფად ტრიალებს, რაც მეტს მუშაობს ბარათი.'],
    disk: ['დისკი', () => 'საწყობი: აქ ინახება ფაილები, ფოტოები და პროგრამები, მათ შორის გამორთვის შემდეგაც.'],
    net: ['ქსელის ბარათი', () => 'კარი ინტერნეტში: ყველაფერი, რასაც იწერ ან აგზავნი, აქ გაივლის. ლურჯი რგოლები მიღებული სიგნალია, ნარინჯისფერი კი გაცემული. ოთხი სვეტი Wi-Fi-ს სიძლიერეს აჩვენებს.'],
    router: ['როუტერი', () => 'სახლის კარიბჭე: ინტერნეტს იღებს და კომპიუტერს გადასცემს, ჰაერით (Wi-Fi) ან კაბელით (Ethernet). ნახატზე როუტერი სქემატურია.'],
    provider: ['პროვაიდერი', () => 'კომპანია, რომელიც ინტერნეტს გაწვდის. ყველა პროგრამის მონაცემი ჯერ მასთან მიდის და მერე სერვერის ქვეყანაში. სადგური პირობითად ქვეყნის შუაში დგას.'],
    cable: ['ქსელის კაბელი', () => 'Ethernet კაბელი: მონაცემები სინათლის წერტილებად მიდის და მოდის. კაბელით კავშირი, როგორც წესი, უფრო სტაბილურია, ვიდრე Wi-Fi.'],
  },
  cableOff: 'Ethernet: კაბელი არ არის შეერთებული', cableOn: (d, u) => `Ethernet: ${d} მოდის, ${u} მიდის`,
  kv: { cpu: 'პროცესორი', ram: 'მეხსიერება', gpu: 'ვიდეობარათი', down: 'მოდის', up: 'მიდის', read: 'კითხულობს', write: 'წერს', load: 'დატვირთვა', speed: 'სიჩქარე', used: 'დაკავებული', free: 'თავისუფალი', temp: 'ტემპერატურა', vram: 'მეხსიერება', drive: n => `${n} თავისუფალია`, signal: 'სიგნალი', pin: 'პაკეტები მოდის', pout: 'პაკეტები მიდის', state: 'მდგომარეობა', max: 'კავშირის სიჩქარე', ping: 'პასუხის დრო', who: 'კომპანია', where: 'ქვეყანა' },
  ghz: v => `${v} გჰც`, mbps: v => `${v} მბიტ/წმ`, perSec: v => `${v}/წმ`, on: 'შეერთებულია', off: 'გათიშულია',
  talks: 'ვის ესაუბრება', silent: 'ჩუმადაა', services: 'რომელი სამსახურები მუშაობს', processes: n => `${n} პროცესი`, top: 'ვინ იყენებს ყველაზე მეტს', uptime: v => `ჩართულია ${v}.`,
  duration: (d, h, m) => (d ? `${d} დღე და ${h} სთ` : h ? `${h} სთ და ${m} წთ` : `${m} წთ`),
  internet: 'ინტერნეტი', conns: n => `${n} კავშირი`, globe: 'ამ სერვერებთან შენი პროგრამები ახლა დაკავშირებულია. ქვეყანა და მფლობელი მისამართით დგინდება, ამიტომ ზოგჯერ მიახლოებითია. დღე და ღამე დედამიწაზე ნამდვილია.',
  pkts: (a, b) => `პაკეტები წამში: ${a} მოდის, ${b} მიდის`, close: 'დახურვა', more: 'დააჭირე და ახლოს ნახავ', all: 'დააჭირე და ნახე ყველა კავშირი', pid: n => `პროცესი ნომერი ${n}`,
  modes: { road: ['მაგისტრალი', 'მონაცემები მინის მილებში დადის. ლეპტოპის ირგვლივ ერთი წრიული გზაა, საიდანაც ყველა პროგრამას თავისი გასასვლელი აქვს.'], galaxy: ['გალაქტიკა', 'მონაცემები ვარსკვლავურ მტვრად მოედინება. რაც უფრო ხშირია მტვერი, მით მეტია მონაცემი.'], circuit: ['მიკროსქემა', 'იატაკი დაფად იქცა. მონაცემები ნეონის ბილიკებზე მიქრის და უკან სინათლის კედელს ტოვებს.'] },
  chillOn: ['ჩილ რეჟიმი ჩაირთო', 'წამში 30 კადრი, ანარეკლის გარეშე და ნაკლები ნაწილაკით.'], chillOff: ['ჩილ რეჟიმი გამოირთო', 'ყველა ეფექტი ისევ ჩართულია.'],
  bar: { help: 'როგორ წავიკითხო ეს ეკრანი', home: 'საწყისი ხედი (Esc)', orbit: 'ავტომატური შემოვლა', panels: 'პანელების დამალვა (H)', lang: 'Switch to English', display: 'სხვა მონიტორზე გადატანა', chill: 'ჩილ რეჟიმი: მშვიდი სურათი, ნაკლები დატვირთვა (C)', fullscreen: 'მთელ ეკრანზე ან ფანჯარაში (F11)', minimize: 'ჩაკეცვა', quit: 'გამოსვლა' },
  help: ['ეს შენი კომპიუტერია, შიგნიდან დანახული', 'ყველაფერი, რაც მოძრაობს, ამ წამს მართლა ხდება.', [
    ['ball', 'ფიგურები პროგრამებია', 'ფორმა აჩვენებს, რისთვისაა პროგრამა, ფერი კი მხოლოდ მისია. დიდი ფიგურა მეტ მეხსიერებას იკავებს, ყვითელი რკალი პროცესორის წილია.'],
    ['net', 'ყველა პროგრამას თავისი ხაზი აქვს', 'ხაზი პროგრამის ფერისაა და ასე გადის: ქსელის ბარათი, როუტერი, პროვაიდერი, სერვერის ქვეყანა. ერთი ხაზი რომ გამოარჩიო, დააჭირე პროგრამას.'],
    ['down', 'ყველა ნაკადს თავისი ფორმა აქვს', 'კომეტა ინტერნეტიდან მოდის, ისარი მიდის, კუბი იკითხება, ფურცელი ინახება. სრული სია მარცხნივაა.'],
    ['modes', 'აირჩიე ანიმაცია', 'სამია: მაგისტრალი, გალაქტიკა და მიკროსქემა. გადართავ ზედა ზოლიდან ან კლავიშებით 1, 2 და 3.'],
    ['move', 'სივრცეში იმოძრავე', 'მარცხენა ღილაკით ატრიალებ, მარჯვენათი გადაადგილდები, გორგოლაჭით უახლოვდები. კლავიშები: W A S D, Q და E.'],
    ['focus', 'დააჭირე ნებისმიერ ნივთს', 'კამერა მასთან მიფრინდება და მერე ირგვლივ შემოუვლი. საწყის ხედზე Esc გაბრუნებს.']], 'გასაგებია'],
};

const en = {
  ...units(['B', 'KB', 'MB', 'GB', 's']), pct,
  wait: ['Listening to the computer', 'The first readings are on their way.'], failed: 'The scene did not load',
  flows: { down: 'Coming from the internet', up: 'Going to the internet', read: 'Reading a file', write: 'Saving a file', cpu: 'Processor computing', gpu: 'Graphics card drawing', ram: 'Memory changing', input: 'You at the controls', live: 'Live call or game' },
  legend: 'What is moving', figures: 'Who is working', power: v => `${v} of its power`, none: 'Not visible', inputOn: 'Active', inputOff: 'Paused', calmRam: 'Steady',
  kinds: { browser: 'Browser', chat: 'Messages and calls', game: 'Game', dev: 'Programming', media: 'Music and video', security: 'Security', system: 'Windows', cloud: 'Cloud', office: 'Documents', driver: 'Driver', tool: 'Tool', ai: 'Artificial intelligence', app: 'Other program', self: 'This app' },
  stars: n => `Stars: ${n} processes`,
  exactOn: 'Traffic per program is exact: every packet is counted.', exactOff: 'Which program uses how much traffic is an estimate. The totals are exact.',
  exactBtn: { on: 'Turn off exact mode', off: 'Turn on exact mode', starting: 'Waiting for permission…' },
  now: 'Who is doing what', news: 'Latest news', ispTag: n => (n ? `Provider: ${n}` : 'Provider'), ms: v => `${v < 10 ? v.toFixed(1) : Math.round(v)} ms`,
  from: { down: 'Downloading', up: 'Sending' },
  doing: { down: 'Downloading', up: 'Sending', read: 'Reading files', write: 'Saving files', cpu: 'Computing', gpu: 'Drawing on the screen', ram: 'Changing its memory' }, idleSay: 'Waiting', ago: n => (n ? `${n} seconds ago` : 'Now'),
  metrics: { cpu: 'Processor', ram: 'Memory', gpu: 'Graphics card', disk: 'Disk', net: 'Internet' },
  cpuSay: v => (v < 18 ? 'Almost resting' : v < 45 ? 'Working calmly' : v < 80 ? 'Computing a lot' : 'Near its limit'),
  screen: v => (v > 80 ? 'Near its limit' : v > 45 ? 'Busy' : v > 18 ? 'Usual rhythm' : 'Calm'), load: 'Load',
  ramSay: (a, b) => `${a} used of ${b}`, temp: v => `${v}°C, ${v < 60 ? 'cool' : v < 80 ? 'warm' : 'hot'}`, notFound: 'Not found',
  diskSay: (r, w) => `Read ${r}, write ${w}`, link: { wifi: 'Wi-Fi', cable: 'Cable', vpn: 'VPN' }, packets: n => `${n} packets/s`, offline: 'No network',
  act: { down: v => `Downloading ${v}`, up: v => `Sending ${v}`, read: v => `Reading ${v}`, write: v => `Saving ${v}`, cpu: v => `Computing, ${v}`, gpu: v => `Drawing, ${v}`, ram: v => `Memory ${v}` }, idle: 'Waiting',
  cap: { down: 'receiving data', up: 'sending data', read: 'reading files', write: 'saving files', cpu: 'computing', gpu: 'drawing on screen', ram: v => (v > 0 ? 'taking memory' : 'returning memory'), live: 'live connection', input: 'you are in control' },
  parts: {
    cpu: ['Processor', n => `The brain of the computer: it carries out every command. The ${n} columns on the board are its threads. The taller a column, the harder it works.`],
    ram: ['Memory', () => 'The desk: everything you have open lies here. The desk is cleared when the computer is switched off. Lit cells are taken space.'],
    gpu: ['Graphics card', () => 'The painter: it draws everything you see on the screen. In this picture the fan spins faster the harder the card works.'],
    disk: ['Disk', () => 'The warehouse: files, photos and programs stay here, even when the power is off.'],
    net: ['Network card', () => 'The door to the internet: everything you download or send passes through here. Blue rings are signal received, orange rings signal sent. The four bars show Wi-Fi strength.'],
    router: ['Router', () => 'The gate of your home: it takes in the internet and hands it to the computer, over the air (Wi-Fi) or by cable (Ethernet). The router here is a schematic drawing.'],
    provider: ['Provider', () => 'The company that brings you the internet. Data of every program goes there first, and then to the country of the server. The station stands in the middle of the country, not at its real address.'],
    cable: ['Network cable', () => 'Ethernet cable: data runs both ways as points of light. A cable is usually steadier than Wi-Fi.'],
  },
  cableOff: 'Ethernet: no cable connected', cableOn: (d, u) => `Ethernet: ${d} in, ${u} out`,
  kv: { cpu: 'Processor', ram: 'Memory', gpu: 'Graphics card', down: 'Coming in', up: 'Going out', read: 'Reading', write: 'Writing', load: 'Load', speed: 'Speed', used: 'Used', free: 'Free', temp: 'Temperature', vram: 'Memory', drive: n => `${n} free`, signal: 'Signal', pin: 'Packets in', pout: 'Packets out', state: 'State', max: 'Link speed', ping: 'Response time', who: 'Company', where: 'Country' },
  ghz: v => `${v} GHz`, mbps: v => `${v} Mbit/s`, perSec: v => `${v}/s`, on: 'Connected', off: 'Not connected',
  talks: 'Who it talks to', silent: 'quiet', services: 'Services running inside', processes: n => `${n} ${n === 1 ? 'process' : 'processes'}`, top: 'Who uses it the most', uptime: v => `Running for ${v}.`,
  duration: (d, h, m) => (d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`),
  internet: 'Internet', conns: n => `${n} connections`, globe: 'Your programs are connected to these servers right now. Country and owner are worked out from the address, so they can be approximate. Day and night on the Earth are real.',
  pkts: (a, b) => `Packets per second: ${a} in, ${b} out`, close: 'Close', more: 'Click to take a closer look', all: 'Click to see every connection', pid: n => `Process number ${n}`,
  modes: { road: ['Highway', 'Data travels in glass pipes. There is one ring road around the laptop, and every program has its own exit.'], galaxy: ['Galaxy', 'Data flows as star dust. The denser the dust, the more data there is.'], circuit: ['Circuit', 'The floor becomes a circuit board. Data races along neon traces and leaves a wall of light behind.'] },
  chillOn: ['Chill mode is on', '30 frames a second, no reflections and fewer particles.'], chillOff: ['Chill mode is off', 'All effects are back.'],
  bar: { help: 'How to read this screen', home: 'Starting view (Esc)', orbit: 'Circle around by itself', panels: 'Hide the panels (H)', lang: 'ქართულად', display: 'Move to another monitor', chill: 'Chill mode: a calmer picture and a lighter load (C)', fullscreen: 'Full screen or window (F11)', minimize: 'Minimise', quit: 'Quit' },
  help: ['This is your computer, seen from the inside', 'Everything that moves is really happening this second.', [
    ['ball', 'Figures are programs', 'The shape shows what a program is for; the colour is its own. A larger figure takes more memory; the yellow arc is its share of the processor.'],
    ['net', 'Every program has its own line', 'The line has the colour of the program and runs through the network card, the router and the provider to the country of the server. Click on a program to single out its line.'],
    ['down', 'Every stream has its own shape', 'A comet comes from the internet, an arrow leaves, a cube is being read, a page is being saved. The full list is on the left.'],
    ['modes', 'Pick an animation', 'There are three: Highway, Galaxy and Circuit. Switch from the bar at the top or with the keys 1, 2 and 3.'],
    ['move', 'Move through the space', 'Drag with the left button to turn, with the right to slide, use the wheel to come closer. Keys: W A S D, Q and E.'],
    ['focus', 'Click on anything', 'The camera flies there and you can walk around it. Esc brings you back.']], 'Got it'],
};

const TABLE = { ka, en };
export let T = ka;
export let LANG = 'ka';
export function setLang(l) { LANG = l; T = TABLE[l]; document.documentElement.lang = l; }
