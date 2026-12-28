const bi = (ka, en) => ({ ka, en });

// Live "What If...?" experiment toggles for all 14 worlds (Level 0, Level 1, and Level 2).
// Designed so complete beginners can test everyday situations ("What if Wi-Fi is weak?", "What if RAM fills up?")
// while developers can test real engineering faults in Level 2 worlds.
export const WHAT_IF = {
  macro: [
    { id: 'ramFull', label: bi('20 პროგრამა ერთად (RAM სავსეა)', '20 Heavy Apps Open (RAM Full)'), tone: 'warn', desc: bi('სამუშაო მაგიდა (RAM) ივსება — კომპიუტერი შენელდა და ეკრანის კადრები ეცემა.', 'The RAM work desk fills up — apps slow down and frames stutter.') },
    { id: 'weakWifi', label: bi('სუსტი Wi-Fi (სქელი კედელი)', 'Weak Wi-Fi Signal'), tone: 'warn', desc: bi('რადიოსიგნალი სუსტდება — ვიდეოს და საიტის გახსნას მეტი დრო სჭირდება.', 'Radio signal drops — online pages and videos take much longer to arrive.') },
    { id: 'offline', label: bi('ინტერნეტი გაითიშა!', 'Internet Disconnected!'), tone: 'danger', desc: bi('გარე ხაზი გაწყდა — საიტები აღარ იხსნება, მაგრამ კომპიუტერის შიდა ფაილები მაინც მუშაობს!', 'Outside line cut — cloud stops, yet local files and programs on your PC still work!') },
    { id: 'virus', label: bi('საეჭვო ფაილის გახსნა', 'Suspicious File Clicked'), tone: 'danger', desc: bi('უცნობი პროგრამა ცდილობს შეღწევას — ნახე როგორ აჩერებს მას უსაფრთხოება და OS!', 'An untrusted download tries to run — watch Security & OS block it!') },
  ],
  hardware: [
    { id: 'ramFault', label: bi('RAM მოდული დაზიანებულია', 'RAM Stick Faulty'), tone: 'danger', desc: bi('ჩართვისას BIOS ამჩნევს დაზიანებას და უსაფრთხოდ აჩერებს კომპიუტერს ჩატვირთვამდე.', 'BIOS detects missing/faulty RAM at power-on and halts startup safely.') },
    { id: 'overheat', label: bi('გადახურება (მტვრიანი ქულერი)', 'Overheating (Blocked Fan)'), tone: 'warn', desc: bi('ტემპერატურა 96°C-მდე ადის — პროცესორი ძალას იკლებს, რომ არ დაიწვას!', 'Temp hits 96°C — the CPU throttles its own speed to protect the chip!') },
    { id: 'noUtf8', label: bi('UTF-8 კოდირება გამორთულია', 'UTF-8 Encoding Off'), tone: 'warn', desc: bi('კომპიუტერი ქართულ ბაიტებს არასწორი ცხრილით კითხულობს — ეკრანზე იეროგლიფები ჩნდება!', 'Georgian bytes decoded with the wrong table turn into unreadable symbols!') },
  ],
  memory: [
    { id: 'ramFull', label: bi('40 ტაბი (RAM გადაივსო)', '40 Tabs (RAM Desk Full)'), tone: 'warn', desc: bi('მაგიდაზე ადგილი აღარაა — სისტემა იძულებულია დროებით ნელ დისკს დაეყრდნოს (Swap).', 'Desk overflows — the OS must spill temporary data onto the much slower SSD.') },
    { id: 'powerLoss', label: bi('დენი უცებ ჩაქრა (Save-მდე!)', 'Power Outage Before Save!'), tone: 'danger', desc: bi('RAM მყისიერად სუფთავდება! გადარჩება მხოლოდ ის, რაც SSD-ზე ან Cloud-ში იყო შენახული.', 'RAM wipes instantly! Only files saved to SSD or Cloud Backup survive.') },
    { id: 'ssdFull', label: bi('SSD საწყობი 99%-ზეა', 'SSD Warehouse 99% Full'), tone: 'danger', desc: bi('ახალი ვიდეოს ან ფაილის ჩაწერა იბლოკება და დისკი მკვეთრად ნელდება.', 'Saving large files fails and drive write speed drops sharply.') },
  ],
  os: [
    { id: 'appFreeze', label: bi('ერთი პროგრამა გაიჭედა!', 'One App Froze (Not Responding)'), tone: 'warn', desc: bi('ერთი აპი 100%-ზე ჭედავს ბირთვს, მაგრამ OS იზოლაციის წყალობით სხვა ფანჯრები ცოცხალია!', 'One app hangs, yet OS Process Isolation keeps the rest of your computer responsive!') },
    { id: 'badDriver', label: bi('დაზიანებული ხმის/ვიდეო დრაივერი', 'Corrupted Device Driver'), tone: 'danger', desc: bi('თარჯიმანი აირია — OS ვერ უკავშირდება მოწყობილობას განახლებამდე.', 'Broken driver translation blocks hardware output until updated or rolled back.') },
    { id: 'adminVirus', label: bi('უცნობ ფაილს მიეცი Admin უფლება', 'Granted Admin to Unknown File'), tone: 'danger', desc: bi('დამცავი კედელი მოიხსნა — პროგრამას ყველა სისტემურ ფაილთან ეხსნება გზა!', 'Safety barrier bypassed — untrusted software gains system-wide access!') },
  ],
  internet: [
    { id: 'weakWifi', label: bi('სუსტი Wi-Fi (შორი ოთახი)', 'Weak Wi-Fi (Thick Walls)'), tone: 'warn', desc: bi('პაკეტების ნაწილი ჰაერში იკარგება და თავიდან იგზავნება (+260 მწმ).', 'Radio packets drop through walls and must retransmit (+260ms).') },
    { id: 'cutCable', label: bi('ზღვის კაბელი დაზიანდა!', 'Undersea Fiber Cut!'), tone: 'warn', desc: bi('პაკეტები ავტომატურად პოულობენ შემოვლით გზას სხვა ქვეყნის გავლით — ინტერნეტი არ ითიშება!', 'Routers automatically detour packets over backup cables — the internet heals itself!') },
    { id: 'wrongDns', label: bi('DNS ვერ პოულობს სახელს', 'DNS Lookup Failed'), tone: 'danger', desc: bi('„სატელეფონო წიგნი“ მიუწვდომელია — სახელი IP მისამართად ვერ ითარგმნა!', 'The internet phonebook fails to translate the website name into an IP address!') },
  ],
  cloud: [
    { id: 'cdn', label: bi('CDN ახლო ასლი ჩართულია', 'Nearby CDN Copy Active'), tone: 'good', desc: bi('ვიდეო/სურათი მოდის ახლო ქალაქის სერვერიდან 14 მწმ-ში ოკეანის გადაკვეთის გარეშე!', 'Served from a nearby city in 14ms without crossing the ocean!') },
    { id: 'trafficSpike', label: bi('მილიონი ვიზიტორი ერთ წამში', '1M Visitors Traffic Spike'), tone: 'warn', desc: bi('დატვირთვის გამანაწილებელი რთავს დამატებით სერვერებს მონაცემთა ცენტრში.', 'Load Balancer spins up extra servers across the Data Center to handle the rush.') },
    { id: 'err500', label: bi('სერვერის შეფერხება (კოდი 500)', 'Server Error (HTTP 500)'), tone: 'danger', desc: bi('შორეულ სერვერს შეეშალა — შენი კომპიუტერი მწყობრშია, საიტი კი ბოდიშს იხდის.', 'Remote server failed — your PC is fine while the service recovers.') },
  ],
  browser: [
    { id: 'noCss', label: bi('გამორთე CSS (მხოლოდ ჩონჩხი)', 'Disable CSS (Raw Skeleton)'), tone: 'warn', desc: bi('ფერები და განლაგება ქრება — რჩება მხოლოდ შიშველი HTML ტექსტი და ბმულები!', 'Colors and layout vanish — revealing the raw readable HTML skeleton underneath!') },
    { id: 'jsFrozen', label: bi('გაჭედილი JavaScript ტაბში', 'Runaway JavaScript in Tab'), tone: 'danger', desc: bi('ღილაკები აღარ რეაგირებს და ანიმაცია ჩერდება ამ ერთ ტაბში.', 'Buttons stop responding and FPS drops inside this isolated tab.') },
    { id: 'cacheHit', label: bi('მეორედ შესვლა (ბრაუზერის ქეში)', 'Repeat Visit (Browser Cache)'), tone: 'good', desc: bi('სურათები და სტილები უკვე შენახულია — გვერდი 5-ჯერ უფრო სწრაფად იხსნება!', 'Saved assets load locally from Browser Cache — 5× faster page open!') },
  ],
  code: [
    { id: 'infLoop', label: bi('უსასრულო ციკლი ალგორითმში', 'Infinite Loop Bug'), tone: 'danger', desc: bi('გამოსვლის წესი დაგვავიწყდა — პროგრამა ერთსა და იმავე ნაბიჯს გაუთავებლად იმეორებს!', 'Forgot the stopping rule — the program repeats forever until stopped!') },
    { id: 'skipTests', label: bi('ტესტირების გამოტოვება', 'Skip Testing & Review'), tone: 'danger', desc: bi('ფარული ბაგი პირდაპირ მომხმარებლებთან იპარება!', 'Hidden bugs slip straight into users’ hands!') },
    { id: 'gitBranch', label: bi('უსაფრთხო Git ბრენჩი', 'Safe Git Feature Branch'), tone: 'good', desc: bi('ახალი იდეა ცალკე განშტოებაში მოწმდება ძირითადი პროგრამის დაუზიანებლად.', 'Changes are tested safely on a branch without risking the main app.') },
  ],
  ai: [
    { id: 'noGrounding', label: bi('უცნობი ფაქტი წყაროს გარეშე (ჰალუცინაცია)', 'Obscure Question Without Sources'), tone: 'danger', desc: bi('AI დამაჯერებელი ტონით იგონებს არარსებულ თარიღს ან ბმულს — საჭიროა გადამოწმება!', 'AI confidently invents a plausible-sounding fake fact — human verification required!') },
    { id: 'withSearch', label: bi('დოკუმენტის / ძებნის მიწოდება (RAG)', 'Provide Real Document / Search'), tone: 'good', desc: bi('მოდელი ეყრდნობა მიწოდებულ ნამდვილ წყაროს — სანდოობა 98%-მდე იზრდება!', 'Grounding AI with real source text boosts factual accuracy to 98%!') },
    { id: 'longContext', label: bi('გადავსებული არეული მიმოწერა', 'Overloaded Messy Chat'), tone: 'warn', desc: bi('მეხსიერების ფანჯარა 96%-ზეა — მოდელს უჭირს მთავარ დეტალზე კონცენტრირება.', 'Context window hits 96% — noise dilutes focus and slows token generation.') },
  ],
  security: [
    { id: 'httpOpen', label: bi('დაუშიფრავი HTTP (ღია ღია ბარათი)', 'Unencrypted HTTP (No Padlock)'), tone: 'danger', desc: bi('პაროლი ღია ტექსტად მიდის — საჯარო Wi-Fi-ში მისი წაკითხვა შესაძლებელია!', 'Passwords travel in plain readable text across intermediate routers!') },
    { id: 'twoFactor', label: bi('2-ფაქტორიანი დაცვა (2FA ჩართულია)', '2-Factor Auth (2FA Enabled)'), tone: 'good', desc: bi('მოპარული პაროლითაც კი უცხო ვერ შევა შენს ტელეფონზე მოსული მეორე კოდის გარეშე!', 'Even a stolen password cannot enter without the second key on your phone!') },
    { id: 'phishingClick', label: bi('ყალბ ბმულზე პაროლის ჩაწერა', 'Typed Password on Fake Link'), tone: 'danger', desc: bi('ადამიანმა თავად ჩაწერა პაროლი ყალბ გვერდზე — მხოლოდ 2FA და პაროლის შეცვლა გიშველის!', 'Tricked by a lookalike domain — 2FA becomes the last line of defense!') },
  ],

  // ---- LEVEL 2 WORLDS (INSIDE BROWSER) ----
  html: [
    { id: 'blockScript', label: bi('Blocking <script> <head>-ში', 'Blocking <script> in <head>'), tone: 'danger', desc: bi('defer-ის გარეშე JS აჩერებს HTML პარსერს — ეკრანი თეთრია!', 'Script without defer halts the HTML parser — blank white screen!') },
    { id: 'divSoup', label: bi('ყველაფერი <div>-ით (No Semantics)', 'Div Soup (No Semantics)'), tone: 'warn', desc: bi('Accessibility და SEO ხე კარგავს ნავიგაციისა და მთავარი შინაარსის სტრუქტურას.', 'Screen readers and search engines lose all structural landmarks.') },
    { id: 'noImgSize', label: bi('სურათი ზომების გარეშე (CLS)', 'Image Missing Width/Height (CLS)'), tone: 'warn', desc: bi('გვიან ჩატვირთული ფოტო ტექსტს და ღილაკს ქვემოთ აგდებს (CLS 0.34!).', 'Late image pushes text & buttons down unexpectedly (CLS 0.34!).') },
  ],
  css: [
    { id: 'reflow', label: bi('width/top ანიმაცია (ჭედვა!)', 'Animate width/top (Reflow!)'), tone: 'danger', desc: bi('ყოველ კადრზე თავიდან ითვლის ყუთების ზომებს — FPS ეცემა 18-მდე!', 'Recalculates box geometry every frame — FPS drops to 18!') },
    { id: 'important', label: bi('!important კონფლიქტი', '!important Escalation'), tone: 'warn', desc: bi('კასკადის ბუნებრივი პრიორიტეტი ირღვევა და სტილები ერთმანეთს ბლოკავს.', 'Natural cascade specificity breaks down into override wars.') },
    { id: 'mobile375', label: bi('ტელეფონის ეკრანი (375px)', 'Mobile Screen (375px)'), tone: 'good', desc: bi('Responsive წესები გვერდს სუფთად აწყობს ერთ სვეტად მობილურისთვის.', 'Media & Container Queries adapt cleanly into a mobile column.') },
  ],
  js: [
    { id: 'blockMain', label: bi('Main Thread-ის გაჭედვა', 'Block Main Thread'), tone: 'danger', desc: bi('მძიმე სინქრონული ციკლი ყინავს Call Stack-ს — კლიკები რიგში იჭედება!', 'Heavy synchronous loop locks the Call Stack — clicks queue up!') },
    { id: 'workerOffload', label: bi('Web Worker-ში გადატანა', 'Offload to Web Worker'), tone: 'good', desc: bi('მძიმე დათვლა გადადის ფონურ ბირთვზე — ეკრანი ისევ 60fps-ით სრიალებს!', 'Heavy math moves to a background CPU thread — UI stays 60fps!') },
    { id: 'waterfall', label: bi('რიგ-რიგობითი await (Waterfall)', 'Sequential Await Waterfall'), tone: 'warn', desc: bi('3 მოთხოვნა ერთმანეთს ელოდება პარალელური Promise.all-ის ნაცვლად.', '3 independent requests wait one-by-one instead of running in parallel.') },
  ],
  webapp: [
    { id: 'rsc', label: bi('Next.js სერვერული კომპონენტები', 'Next.js Server Components'), tone: 'good', desc: bi('მზა HTML მოდის სერვერიდან — ბრაუზერში ჩასატვირთი JS მკვეთრად მცირდება!', 'Server renders static UI directly — shipping 60% less client JS!') },
    { id: 'ctxStorm', label: bi('ზედმეტი Re-render შტორმი', 'Context Re-render Storm'), tone: 'danger', desc: bi('არასწორი სტეიტის გამო 42 კომპონენტი ტყუილად იხატება ყოველ კლიკზე!', 'Unmemoized Context triggers 42 wasted component re-renders!') },
    { id: 'useAny', label: bi('TypeScript `any` (ფარის გამორთვა)', 'Use `any` (Disable Type Shield)'), tone: 'danger', desc: bi('ტიპების დაცვა გამოირთო — შეცდომა პირდაპირ მომხმარებლის ეკრანზე ფეთქდება!', 'Type checking disabled — runtime crash reaches production!') },
  ],
};

// Interactive Multi-Step Scenarios for All 14 Worlds
export const SCENARIOS = {
  // =========================================================================
  // LEVEL 0: EVERYDAY DIGITAL WORLD JOURNEYS FOR COMPLETE BEGINNERS
  // =========================================================================
  macro: [
    {
      id: 'open-video',
      title: bi('YouTube ვიდეოს ან საიტის გახსნა', 'Opening a YouTube Video or Website'),
      summary: bi('ნახე რა ხდება წამის მეათედში, როცა ბმულს აჭერ: შენი კომპიუტერი → ბრაუზერი → სახლის როუტერი → დედამიწის სერვერები → ეკრანი!', 'Watch what happens in a split second when you tap a link: Computer → Browser → Home Router → Global Cloud → Screen!'),
      steps: [
        {
          id: 'tap', duration: 3.4, focus: 'hardware',
          title: bi('1. შენი შეხება და ოპერაციული სისტემა', '1. Your Click & the Operating System'),
          narration: bi('მაუსზე დაჭერა ელექტრულ სიგნალად შედის კომპიუტერში; ოპერაციული სისტემა ხვდება, რომ კლიკი ბრაუზერის ფანჯარას ეკუთვნის.', 'Your mouse click enters the motherboard as an electrical pulse; the Operating System routes it straight to the open Browser window.'),
          flows: [{ from: 'hardware', to: 'os', kind: 'input', rate: 14 }, { from: 'os', to: 'browser', kind: 'cpu', rate: 16 }, { from: 'hardware', to: 'memory', kind: 'ram', rate: 10 }],
          activeNodes: { hardware: 0.95, os: 0.85, browser: 0.7 },
          metrics: { cpu: 22, ram: 38, net: 24, fps: 60 },
          whatIfHooks: {
            ramFull: {
              narration: bi('🐢 20 მძიმე პროგრამაა გახსნილი! სამუშაო მაგიდა (RAM) 96%-ზეა — კომპიუტერს უჭირს სწრაფი გადართვა და კადრები 26-მდე დაეცა.', '🐢 20 heavy apps open! RAM desk is 96% full — switching windows lags and smoothness drops to 26 fps.'),
              blockedNodes: ['memory'],
              metricsDelta: { cpu: 78, ram: 96, fps: 26 },
            },
            virus: {
              narration: bi('🛡️ საეჭვო ფაილმა სცადა ფონურად გაშვება! უსაფრთხოების ფარმა და ოპერაციულმა სისტემამ ის იზოლირებულ ყუთში დაბლოკეს!', '🛡️ A suspicious file tried to launch! Security and the Operating System quarantined it before it could touch your data!'),
              errorNodes: ['security'],
              flows: [{ from: 'security', to: 'os', kind: 'gpu', rate: 22 }],
              metricsDelta: { cpu: 44 },
            },
          },
        },
        {
          id: 'to-router', duration: 3.6, focus: 'router-net',
          title: bi('2. ბრაუზერი → უსაფრთხოება → სახლის როუტერი', '2. Browser → Encryption → Home Router'),
          narration: bi('ბრაუზერი კეტავს შენს მოთხოვნას დაშიფრულ კონვერტში (HTTPS) და Wi-Fi ტალღებით ან კაბელით უგზავნის სახლის როუტერს.', 'The browser seals your request inside an encrypted HTTPS envelope and beams it over Wi-Fi or cable to your home router.'),
          flows: [{ from: 'security', to: 'browser', kind: 'gpu', rate: 12 }, { from: 'browser', to: 'router-net', kind: 'up', rate: 18 }, { from: 'hardware', to: 'router-net', kind: 'up', rate: 14 }],
          activeNodes: { browser: 0.9, security: 0.75, 'router-net': 1.0 },
          metrics: { cpu: 20, ram: 40, net: 34, fps: 60 },
          whatIfHooks: {
            weakWifi: {
              narration: bi('📶 სუსტი Wi-Fi! სქელი კედლების გამო სიგნალი იკარგება — პაკეტები რამდენჯერმე თავიდან იგზავნება (310 მწმ).', '📶 Weak Wi-Fi! Thick walls absorb the radio signal — packets retry and response time climbs to 310ms.'),
              blockedNodes: ['router-net'],
              metricsDelta: { net: 310 },
              speedMult: 0.5,
            },
            offline: {
              narration: bi('🔌 ინტერნეტი გათიშულია! როუტერი ვერ გადის გარე ხაზზე — საიტი ვერ იხსნება, თუმცა კომპიუტერის ლოკალური პროგრამები ჩვეულებრივ მუშაობს!', '🔌 Internet disconnected! Traffic stops at the home router — websites cannot load, yet local files on your PC still work fine!'),
              errorNodes: ['router-net'],
              blockedNodes: ['cloud'],
              metricsDelta: { net: 599 },
            },
          },
        },
        {
          id: 'cloud-reply', duration: 3.8, focus: 'cloud',
          title: bi('3. მოგზაურობა დედამიწის სერვერებამდე („ღრუბელი“)', '3. Across Earth to the Cloud Servers'),
          narration: bi('როუტერიდან სიგნალი ქუჩისა და ზღვის ფსკერის ოპტიკური კაბელებით მიქრის მონაცემთა ცენტრამდე, საიდანაც ვიდეოსა და გვერდის ნაწილები ბრუნდება!', 'From your router, laser pulses race through undersea cables to a Data Center, streaming video and page packets back to your room!'),
          flows: [{ from: 'router-net', to: 'cloud', kind: 'up', rate: 18 }, { from: 'cloud', to: 'router-net', kind: 'down', rate: 24 }, { from: 'router-net', to: 'browser', kind: 'down', rate: 22 }],
          activeNodes: { cloud: 1.0, 'router-net': 0.85, browser: 0.85 },
          metrics: { cpu: 26, ram: 44, net: 42, fps: 60 },
          whatIfHooks: {
            offline: {
              narration: bi('🔌 გარე ხაზი გათიშულია — სერვერამდე პაკეტები ვერ აღწევს.', '🔌 Offline — packets cannot reach remote cloud servers.'),
              errorNodes: ['router-net'], blockedNodes: ['cloud'],
              flows: [{ from: 'browser', to: 'router-net', kind: 'write', rate: 10 }],
              metricsDelta: { net: 599 },
            },
            weakWifi: {
              narration: bi('📶 ვიდეო ნელა ივსება (Buffering), რადგან როუტერიდან ლეპტოპამდე სუსტი Wi-Fi სიგნალია.', '📶 Video buffers slowly across the weak Wi-Fi link inside the house.'),
              metricsDelta: { net: 340 }, speedMult: 0.5,
            },
          },
        },
        {
          id: 'draw-screen', duration: 3.4, focus: 'browser',
          title: bi('4. ბრაუზერი და ვიდეობარათი ხატავენ ეკრანს', '4. Browser & Graphics Card Paint Your Screen'),
          narration: bi('ბრაუზერი აწყობს მოსულ HTML/CSS/JS კოდს, ინახავს დროებით RAM-ში, ხოლო კომპიუტერის ვიდეობარათი წამში 60 კადრით აცოცხლებს ეკრანს!', 'The browser assembles the HTML/CSS/JS blueprints in RAM while your computer’s GPU lights millions of pixels 60 times a second!'),
          flows: [{ from: 'browser', to: 'memory', kind: 'ram', rate: 14 }, { from: 'browser', to: 'os', kind: 'read', rate: 14 }, { from: 'os', to: 'hardware', kind: 'gpu', rate: 22 }],
          activeNodes: { browser: 1.0, memory: 0.75, hardware: 0.9 },
          metrics: { cpu: 30, ram: 46, net: 26, fps: 60 },
          whatIfHooks: {
            ramFull: {
              narration: bi('🐢 სავსე RAM-ის გამო ვიდეო და სქროლი წყვეტებით მოძრაობს — ზედმეტი პროგრამების დახურვა მყისიერად უშველის!', '🐢 Crowded RAM makes scrolling stutter — closing unused programs frees the desk right away!'),
              blockedNodes: ['memory'],
              metricsDelta: { ram: 97, fps: 22 },
            },
          },
        },
      ],
    },
    {
      id: 'boot-and-local',
      title: bi('კომპიუტერის ჩართვა და ფაილზე მუშაობა', 'Turning On the PC & Saving a File'),
      summary: bi('ინტერნეტის გარეშეც კი შენს კომპიუტერში მთელი სამყარო მუშაობს: რკინა → ოპერაციული სისტემა → მეხსიერება → პროგრამა.', 'Even without internet, a complete world runs inside your desk: Hardware → Operating System → Memory & Disk → Programs.'),
      steps: [
        {
          id: 'wake', duration: 3.3, focus: 'hardware',
          title: bi('1. დენის ღილაკი აღვიძებს დედაპლატას', '1. Power Button Wakes the Motherboard'),
          narration: bi('დენი შედის დედაპლატაში, პროცესორი ამოწმებს ნაწილებს და SSD საწყობიდან აღვიძებს ოპერაციულ სისტემას.', 'Electricity flows across the motherboard; the processor checks all parts and wakes the Operating System from the SSD.'),
          flows: [{ from: 'hardware', to: 'memory', kind: 'read', rate: 16 }, { from: 'hardware', to: 'os', kind: 'cpu', rate: 18 }],
          activeNodes: { hardware: 1.0, os: 0.8, memory: 0.7 },
          metrics: { cpu: 34, ram: 22, net: 0, fps: 60 },
        },
        {
          id: 'open-app', duration: 3.4, focus: 'memory',
          title: bi('2. პროგრამის გადმოტანა RAM-ის სამუშაო მაგიდაზე', '2. Copying Your App onto the RAM Desk'),
          narration: bi('როცა პროგრამას ან დოკუმენტს ხსნი, OS-ს მისი ასლი SSD საწყობიდან სწრაფ RAM მაგიდაზე გადმოაქვს სამუშაოდ.', 'When you open an app or photo, the OS copies it from the permanent SSD warehouse onto the fast RAM desk.'),
          flows: [{ from: 'os', to: 'code', kind: 'read', rate: 14 }, { from: 'memory', to: 'hardware', kind: 'ram', rate: 18 }, { from: 'code', to: 'os', kind: 'write', rate: 14 }],
          activeNodes: { memory: 1.0, code: 0.85, os: 0.8 },
          metrics: { cpu: 24, ram: 42, net: 0, fps: 60 },
          whatIfHooks: {
            offline: {
              narration: bi('✅ დააკვირდი: ინტერნეტი გათიშულია, მაგრამ შენს კომპიუტერში შენახული ფაილები და პროგრამები 100%-ით უპრობლემოდ მუშაობს!', '✅ Notice: even with internet unplugged, local apps and files stored on your computer work 100% normally!'),
              metricsDelta: { net: 0, fps: 60 },
            },
          },
        },
      ],
    },
    {
      id: 'ask-ai',
      title: bi('კითხვის დასმა ხელოვნური ინტელექტისთვის (AI)', 'Asking Artificial Intelligence a Question'),
      summary: bi('სად მიდის შენი კითხვა, როცა ChatGPT-ს ან Claude-ს სწერ, და როგორ იქმნება პასუხი სიტყვა-სიტყვით.', 'Where your prompt actually travels when you message AI, and how tokens stream back.'),
      steps: [
        {
          id: 'prompt-out', duration: 3.3, focus: 'ai',
          title: bi('1. კითხვა მიდის დაცული არხით Cloud GPU-ებთან', '1. Encrypted Prompt Travels to Cloud GPUs'),
          narration: bi('მძიმე AI მოდელი შენს ლეპტოპში კი არა, მონაცემთა ცენტრის მძლავრ GPU სერვერებზე ცხოვრობს. ბრაუზერი შენს კითხვას დაშიფრულად აგზავნის.', 'Frontier AI runs on giant GPU clusters in Data Centers. Your browser sends your encrypted prompt across the internet.'),
          flows: [{ from: 'browser', to: 'ai', kind: 'live', rate: 18 }, { from: 'browser', to: 'router-net', kind: 'up', rate: 16 }, { from: 'router-net', to: 'cloud', kind: 'up', rate: 18 }],
          activeNodes: { browser: 0.85, ai: 1.0, cloud: 0.9 },
          metrics: { cpu: 18, ram: 40, net: 38, fps: 60 },
        },
        {
          id: 'stream-back', duration: 3.5, focus: 'code',
          title: bi('2. პასუხი მოდის ტოკენ-ტოკენ, ადამიანი ამოწმებს', '2. Tokens Stream Back for Human Review'),
          narration: bi('AI წამში ათობით სიტყვის ნაწილს (ტოკენს) გიბრუნებს ეკრანზე — შენ კი, როგორც არქიტექტორი, აფასებ და იყენებ შედეგს.', 'AI streams tokens live back to your browser — where human judgment reviews and applies the answer.'),
          flows: [{ from: 'cloud', to: 'router-net', kind: 'down', rate: 20 }, { from: 'ai', to: 'browser', kind: 'live', rate: 22 }, { from: 'ai', to: 'code', kind: 'write', rate: 14 }],
          activeNodes: { ai: 1.0, browser: 0.9, code: 0.8 },
          metrics: { cpu: 22, ram: 42, net: 32, fps: 60 },
        },
      ],
    },
  ],

  // =========================================================================
  // LEVEL 1 — 1. HARDWARE (ELECTRICITY TO PIXELS & BOOT)
  // =========================================================================
  hardware: [
    {
      id: 'key-to-pixel',
      title: bi('კლავიშზე დაჭერიდან ეკრანის ასომდე („ა“)', 'From Keypress to a Letter on Screen'),
      summary: bi('როგორ იქცევა თითის ერთი დაჭერა 0-ებად და 1-ებად, UTF-8 კოდად და განათებულ პიქსელებად.', 'How pressing one key turns into 0s & 1s, UTF-8 numbers, CPU instructions, and glowing RGB pixels.'),
      steps: [
        {
          id: 'press', duration: 3.2, focus: 'io',
          title: bi('1. კლავიში კრავს წრედს → 0 და 1', '1. Keypress Closes a Switch → 0s and 1s'),
          narration: bi('კლავიატურაზე აჭერ ასო „ა“-ს. მიკრო-ჩამრთველი უშვებს დენის იმპულსებს (0 და 1) დედაპლატის ბილიკით.', 'You press the letter "ა". A tiny switch sends electrical pulses of 0s and 1s onto the motherboard.'),
          flows: [{ from: 'io', to: 'electricity', kind: 'input', rate: 18 }, { from: 'electricity', to: 'encoding', kind: 'read', rate: 16 }],
          activeNodes: { io: 1.0, electricity: 0.95, encoding: 0.7 },
          metrics: { cpu: 18, gpu: 16, temp: 46, boot: 12 },
        },
        {
          id: 'utf-cpu', duration: 3.4, focus: 'cpu',
          title: bi('2. UTF-8 თარგმანი და პროცესორის ბრძანება', '2. UTF-8 Lookup & CPU Processing'),
          narration: bi('UTF-8 ცხრილი ამბობს, რომ ეს ბაიტები ქართული ასო „ა“ არის; პროცესორი (CPU) ითვლის სად უნდა დაიწეროს ის ხაზზე.', 'UTF-8 identifies the bytes as Georgian "ა", and the CPU calculates exact cursor placement.'),
          flows: [{ from: 'encoding', to: 'cpu', kind: 'ram', rate: 18 }, { from: 'electricity', to: 'cpu', kind: 'cpu', rate: 16 }],
          activeNodes: { encoding: 0.95, cpu: 1.0 },
          metrics: { cpu: 36, gpu: 22, temp: 52, boot: 14 },
          whatIfHooks: {
            noUtf8: {
              narration: bi('⚠ UTF-8 გამორთულია! პროგრამამ ბაიტები ძველი ცხრილით წაიკითხა — „ა“-ს ნაცვლად ეკრანზე „áƒ“ გამოჩნდა!', '⚠ UTF-8 disabled! The bytes were misread with an old table, scrambling Georgian script into garbage symbols!'),
              errorNodes: ['encoding'],
              metricsDelta: { boot: 180 },
            },
            overheat: {
              narration: bi('🌡️ გადახურება (96°C)! მტვრით გაჭედილი ქულერის გამო პროცესორი სიჩქარეს ანახევრებს თავის დასაცავად.', '🌡️ Overheating (96°C)! Blocked airflow forces the CPU to throttle speed in half to prevent damage.'),
              errorNodes: ['cpu'],
              metricsDelta: { cpu: 94, temp: 96, boot: 340 },
            },
          },
        },
        {
          id: 'gpu-paint', duration: 3.3, focus: 'gpu',
          title: bi('3. ვიდეობარათი (GPU) ანთებს RGB პიქსელებს', '3. GPU Lights Up RGB Screen Pixels'),
          narration: bi('ვიდეობარათი აფერადებს ეკრანის პაწაწინა წითელ-მწვანე-ლურჯ (RGB) წერტილებს და შენს თვალწინ მყისიერად ჩნდება ასო „ა“!', 'The GPU blends tiny Red, Green, and Blue sub-pixels on your monitor — drawing a crisp letter in milliseconds!'),
          flows: [{ from: 'cpu', to: 'gpu', kind: 'gpu', rate: 20 }, { from: 'gpu', to: 'io', kind: 'down', rate: 22 }],
          activeNodes: { gpu: 1.0, io: 0.9, cpu: 0.6 },
          metrics: { cpu: 24, gpu: 44, temp: 50, boot: 16 },
        },
      ],
    },
    {
      id: 'power-boot',
      title: bi('რა ხდება ჩართვის ღილაკზე დაჭერისას (BIOS)', 'What Happens When You Press Power (BIOS)'),
      summary: bi('როგორ იღვიძებს სრულიად გამორთული კომპიუტერი პირველ წამებში.', 'How a completely cold machine tests itself and wakes up.'),
      steps: [
        {
          id: 'post', duration: 3.4, focus: 'bios',
          title: bi('1. BIOS / UEFI ამოწმებს ნაწილებს', '1. BIOS / UEFI Hardware Self-Test'),
          narration: bi('დედაპლატაზე ჩაშენებული BIOS ჩიპი იღვიძებს პირველი და ამოწმებს: პროცესორი, RAM და ეკრანი მწყობრშია?', 'The tiny BIOS chip on the board wakes first and checks that CPU, RAM, and GPU are healthy.'),
          flows: [{ from: 'bios', to: 'cpu', kind: 'up', rate: 18 }, { from: 'cpu', to: 'gpu', kind: 'gpu', rate: 14 }],
          activeNodes: { bios: 1.0, cpu: 0.8, gpu: 0.7 },
          metrics: { cpu: 30, gpu: 18, temp: 42, boot: 140 },
          whatIfHooks: {
            ramFault: {
              narration: bi('🚨 RAM დაზიანებულია! BIOS აჩერებს ჩართვას და გამოსცემს სიგნალს — სანამ ნაწილი არ გასწორდება, სისტემა ვერ ჩაირთვება.', '🚨 Faulty RAM detected! BIOS halts startup immediately with a diagnostic signal before loading the OS.'),
              errorNodes: ['bios', 'cpu'],
              blockedNodes: ['gpu', 'io'],
              metricsDelta: { cpu: 4, boot: 999 },
            },
          },
        },
        {
          id: 'handoff', duration: 3.3, focus: 'cpu',
          title: bi('2. მართვის გადაცემა ოპერაციული სისტემისთვის', '2. Handing Control to the Operating System'),
          narration: bi('როცა ყველაფერი რიგზეა, BIOS აღვიძებს დისკზე ჩაწერილ ოპერაციულ სისტემას და ეკრანი ინთება!', 'Once every check passes, BIOS hands control to the Operating System and lights your welcome screen!'),
          flows: [{ from: 'bios', to: 'cpu', kind: 'cpu', rate: 18 }, { from: 'cpu', to: 'gpu', kind: 'gpu', rate: 18 }, { from: 'gpu', to: 'io', kind: 'down', rate: 18 }],
          activeNodes: { cpu: 0.95, gpu: 0.9, io: 0.85 },
          metrics: { cpu: 38, gpu: 32, temp: 48, boot: 210 },
          whatIfHooks: {
            ramFault: {
              narration: bi('⛔ კომპიუტერი გაჩერებულია BIOS ტესტზე.', '⛔ Startup remains halted at BIOS self-test.'),
              errorNodes: ['bios'], blockedNodes: ['cpu', 'gpu'], metricsDelta: { boot: 999 },
            },
          },
        },
      ],
    },
  ],

  // =========================================================================
  // LEVEL 1 — 2. MEMORY, SSD & FILES
  // =========================================================================
  memory: [
    {
      id: 'edit-and-save',
      title: bi('ფოტოს ან დოკუმენტის გახსნა, შეცვლა და შენახვა', 'Opening, Editing & Saving a Document'),
      summary: bi('ნახე რატომ იკარგება შეუნახავი ფაილი დენის წასვლისას და როგორ გვიცავს SSD და Cloud Backup.', 'See why unsaved work lives in RAM, how Save writes to SSD, and how Cloud Backup protects everything.'),
      steps: [
        {
          id: 'load-ram', duration: 3.3, focus: 'ram-desk',
          title: bi('1. ფაილის გახსნა: SSD საწყობი → RAM მაგიდა', '1. Open File: SSD Warehouse → RAM Desk'),
          narration: bi('საქაღალდეში პოულობ ფაილს. კომპიუტერი მის ასლს SSD საწყობიდან სწრაფ RAM მაგიდაზე დებს, ხოლო აქტიურ ნაწილს — CPU ქეშში.', 'You double-click a file. Its bytes copy from the SSD warehouse onto the fast RAM desk and CPU cache pocket.'),
          flows: [{ from: 'files-tree', to: 'ssd-warehouse', kind: 'read', rate: 14 }, { from: 'ssd-warehouse', to: 'ram-desk', kind: 'read', rate: 20 }, { from: 'ram-desk', to: 'cpu-cache', kind: 'ram', rate: 22 }],
          activeNodes: { 'files-tree': 0.85, 'ssd-warehouse': 0.9, 'ram-desk': 1.0, 'cpu-cache': 0.9 },
          metrics: { ram: 46, ssd: 240, speed: 6800, safe: 100 },
          whatIfHooks: {
            ramFull: {
              narration: bi('🐢 40 მძიმე ტაბია გახსნილი — RAM მაგიდა 97%-ზეა! კომპიუტერს უწევს ნელი დისკის დახმარება და სიჩქარე 140 MB/s-მდე ეცემა.', '🐢 40 heavy tabs open — RAM desk is 97% full! Swapping onto disk drops access speed down to 140 MB/s.'),
              blockedNodes: ['ram-desk'],
              metricsDelta: { ram: 97, speed: 140 },
            },
          },
        },
        {
          id: 'unsaved-work', duration: 3.4, focus: 'cpu-cache',
          title: bi('2. მუშაობის პროცესი (ცვლილება ჯერ მხოლოდ RAM-შია!)', '2. Editing Live (Changes Exist Only in RAM!)'),
          narration: bi('სანამ წერ ან ხატავ, ახალი ტექსტი ელვის სისწრაფით ტრიალებს CPU ქეშსა და RAM-ს შორის — SSD საწყობში ჯერ არაფერი ჩაწერილა!', 'While you type, edits fly at nanosecond speed between CPU Cache and RAM — nothing is written to SSD until you Save!'),
          flows: [{ from: 'ram-desk', to: 'cpu-cache', kind: 'ram', rate: 24 }],
          activeNodes: { 'ram-desk': 1.0, 'cpu-cache': 1.0 },
          metrics: { ram: 52, ssd: 240, speed: 18500, safe: 75 },
          whatIfHooks: {
            powerLoss: {
              narration: bi('⚡ დენი ჩაქრა Save-მდე! RAM წამში დაცარიელდა — ბოლო შეუნახავი აბზაცი დაიკარგა, SSD-ზე კი ძველი ვერსია გადარჩა!', '⚡ Power lost before Save! RAM wiped clean instantly — unsaved edits vanished, while old saved files on SSD survived!'),
              errorNodes: ['ram-desk', 'cpu-cache'],
              metricsDelta: { ram: 0, speed: 0, safe: 40 },
            },
          },
        },
        {
          id: 'save-backup', duration: 3.5, focus: 'ssd-warehouse',
          title: bi('3. შენახვა (Ctrl+S) SSD-ზე და ასლი Cloud-ში', '3. Save (Ctrl+S) to SSD & Sync to Cloud'),
          narration: bi('„შენახვაზე“ დაჭერისას ცვლილება მუდმივად იწერება SSD საწყობში, Cloud Drive კი მეორე უსაფრთხო ასლს ინახავს სერვერზე!', 'Pressing Save commits your file permanently to the SSD warehouse, while Cloud Sync backs up a second copy online!'),
          flows: [{ from: 'ram-desk', to: 'ssd-warehouse', kind: 'write', rate: 20 }, { from: 'ssd-warehouse', to: 'files-tree', kind: 'read', rate: 16 }, { from: 'files-tree', to: 'cloud-drive', kind: 'up', rate: 16 }],
          activeNodes: { 'ssd-warehouse': 1.0, 'files-tree': 0.85, 'cloud-drive': 0.95 },
          metrics: { ram: 48, ssd: 239, speed: 3600, safe: 100 },
          whatIfHooks: {
            ssdFull: {
              narration: bi('🚨 SSD დისკი სავსეა (დარჩა 1 GB)! დიდი ვიდეოს ჩაწერა ვერ მოხერხდა — საჭიროა ძველი Downloads ფაილების გასუფთავება.', '🚨 SSD almost full (1 GB left)! Large file write failed — clear old downloads or move big videos to external storage.'),
              errorNodes: ['ssd-warehouse'],
              metricsDelta: { ssd: 1, speed: 95, safe: 55 },
            },
          },
        },
      ],
    },
  ],

  // =========================================================================
  // LEVEL 1 — 3. OPERATING SYSTEM (CONDUCTOR)
  // =========================================================================
  os: [
    {
      id: 'multitask',
      title: bi('როგორ მუშაობს 5 პროგრამა ერთდროულად ჩხუბის გარეშე', 'How 5 Apps Share One Computer Safely'),
      summary: bi('მუსიკა უკრავს, ბრაუზერი ღიაა და კამერა ირთვება — ნახე როგორ დირიჟორობს OS ბირთვი.', 'Music plays, browser scrolls, and a video call asks for camera permission — conducted by the OS Kernel.'),
      steps: [
        {
          id: 'boxes', duration: 3.3, focus: 'processes',
          title: bi('1. თითო პროგრამას — საკუთარი იზოლირებული ყუთი', '1. Every App Gets an Isolated Process Box'),
          narration: bi('OS ბირთვი თითოეულ გაშვებულ პროგრამას ცალკე დაცულ „ყუთში“ (პროცესში) სვამს და წამში ათასჯერ უნაწილებს პროცესორის დროს.', 'The Kernel places each running program inside a walled memory box (Process) and shares CPU slices fairly.'),
          flows: [{ from: 'processes', to: 'kernel', kind: 'cpu', rate: 20 }, { from: 'os-family', to: 'kernel', kind: 'read', rate: 12 }],
          activeNodes: { processes: 1.0, kernel: 0.95 },
          metrics: { procs: 68, cpu: 26, iso: 100, resp: 12 },
          whatIfHooks: {
            appFreeze: {
              narration: bi('🧊 ერთი პროგრამა გაიჭედა (Not Responding)! მაგრამ იზოლაციის წყალობით მაუსი და სხვა პროგრამები არ გაყინულა — Task Manager-ით მხოლოდ მას დახურავ!', '🧊 One app froze! Thanks to Process Isolation, other windows keep working smoothly and you can close just the stuck app!'),
              errorNodes: ['processes'],
              metricsDelta: { cpu: 92, iso: 100, resp: 48 },
            },
          },
        },
        {
          id: 'perm-driver', duration: 3.5, focus: 'kernel',
          title: bi('2. ნებართვის შემოწმება და დრაივერით საუბარი რკინასთან', '2. Permission Check & Hardware Drivers'),
          narration: bi('აპი ითხოვს კამერისა და ხმის ჩართვას. Kernel ჯერ შენ გეკითხება უფლებას, შემდეგ კი დრაივერის („თარჯიმნის“) გავლით რთავს მოწყობილობას.', 'An app asks for the microphone. The Kernel checks your permission, then speaks to the audio chip through its Device Driver.'),
          flows: [{ from: 'gui-cli', to: 'kernel', kind: 'input', rate: 16 }, { from: 'kernel', to: 'drivers', kind: 'down', rate: 20 }],
          activeNodes: { 'gui-cli': 0.85, kernel: 1.0, drivers: 0.95 },
          metrics: { procs: 70, cpu: 28, iso: 100, resp: 14 },
          whatIfHooks: {
            badDriver: {
              narration: bi('🔇 დრაივერი დაზიანებულია! Kernel ვერ აგებინებს ხმის ჩიპს ბრძანებას — საჭიროა ოფიციალური განახლება.', '🔇 Corrupted driver! The Kernel cannot translate commands to the audio device until the driver is updated.'),
              errorNodes: ['drivers'],
              metricsDelta: { resp: 210 },
            },
            adminVirus: {
              narration: bi('🚨 უცნობ ფაილს მიეცი ადმინისტრატორის უფლება! იზოლაციის ფარი დაეცა (25%) — პროგრამას სხვის ფაილებთანაც გაეხსნა გზა!', '🚨 Admin rights granted to an unknown file! Isolation shield drops to 25% — it can now read and alter any folder!'),
              errorNodes: ['kernel', 'processes'],
              metricsDelta: { iso: 25, resp: 190 },
            },
          },
        },
      ],
    },
  ],

  // =========================================================================
  // LEVEL 1 — 4. INTERNET PATH (ROUTER, PACKETS, DNS, UNDERSEA FIBER)
  // =========================================================================
  internet: [
    {
      id: 'photo-journey',
      title: bi('მესიჯისა და ფოტოს გზა: თბილისი → ზღვის ფსკერი → მსოფლიო', 'A Photo’s Journey: Your Room → Undersea Cable → World'),
      summary: bi('როგორ იჭრება ფოტო პატარა პაკეტებად, პოულობს მისამართს DNS-ით და ლაზერის სხივით კვეთს ზღვას.', 'Watch a photo split into numbered packets, look up an IP via DNS, and race across undersea fiber.'),
      steps: [
        {
          id: 'dns-find', duration: 3.2, focus: 'dns-book',
          title: bi('1. Wi-Fi → როუტერი → DNS სატელეფონო წიგნი', '1. Wi-Fi → Home Router → DNS Phonebook'),
          narration: bi('მოწყობილობა უკავშირდება სახლის როუტერს და DNS-ში კითხულობს: „რა არის ამ საიტის ციფრული IP მისამართი?“', 'Your device talks to the home router and asks DNS to translate the website name into a numerical IP address.'),
          flows: [{ from: 'wifi-cable', to: 'home-router', kind: 'up', rate: 16 }, { from: 'home-router', to: 'dns-book', kind: 'read', rate: 18 }],
          activeNodes: { 'wifi-cable': 0.85, 'home-router': 0.9, 'dns-book': 1.0 },
          metrics: { ping: 18, signal: 96, hops: 2, km: 25 },
          whatIfHooks: {
            wrongDns: {
              narration: bi('📕 DNS ვერ პოულობს მისამართს! სახელი IP-ად ვერ ითარგმნა — კავშირი პირველივე ნაბიჯზე ჩერდება.', '📕 DNS lookup failed! Without an IP address, packets do not know where on Earth to go.'),
              errorNodes: ['dns-book'], blockedNodes: ['packets', 'isp-sea'],
              metricsDelta: { ping: 650, signal: 40 },
            },
            weakWifi: {
              narration: bi('📶 სუსტი Wi-Fi კედლებს მიღმა (სიგნალი 38%) — როუტერამდე მისვლასაც კი დამატებითი დრო სჭირდება.', '📶 Weak Wi-Fi behind thick walls (38% signal) — packets retry just to reach the home router.'),
              blockedNodes: ['wifi-cable'],
              metricsDelta: { ping: 280, signal: 38 },
              speedMult: 0.5,
            },
          },
        },
        {
          id: 'slice-packets', duration: 3.4, focus: 'packets',
          title: bi('2. დაჭრა პატარა დანომრილ პაკეტებად', '2. Slicing Data into Numbered Packets'),
          narration: bi('მთლიანი ფოტო ვერ გაეტევა ხაზში — ის იჭრება ასობით პატარა დანომრილ კონვერტად (პაკეტად), თითოეულს ეწერება მიმღების IP.', 'The photo is sliced into hundreds of tiny numbered packets, each stamped with sender and destination IPs.'),
          flows: [{ from: 'wifi-cable', to: 'home-router', kind: 'up', rate: 18 }, { from: 'home-router', to: 'packets', kind: 'cpu', rate: 22 }],
          activeNodes: { 'home-router': 0.9, packets: 1.0 },
          metrics: { ping: 28, signal: 96, hops: 3, km: 120 },
        },
        {
          id: 'undersea', duration: 3.8, focus: 'isp-sea',
          title: bi('3. ლაზერის სხივი ზღვის ფსკერის კაბელში', '3. Laser Pulses Through Undersea Fiber'),
          narration: bi('პროვაიდერი პაკეტებს უშვებს შავი ზღვისა და ევროპის ოპტიკურ კაბელებში სინათლის სხივად — და პასუხიც უკან მოქრის!', 'Your ISP launches the packets as laser pulses across Black Sea and European glass fiber — and the reply races back!'),
          flows: [{ from: 'packets', to: 'isp-sea', kind: 'up', rate: 22 }, { from: 'isp-sea', to: 'home-router', kind: 'down', rate: 22 }],
          activeNodes: { packets: 0.85, 'isp-sea': 1.0, 'home-router': 0.85 },
          metrics: { ping: 54, signal: 97, hops: 7, km: 3200 },
          whatIfHooks: {
            cutCable: {
              narration: bi('🌊 მთავარი ზღვის კაბელი დაზიანდა! მაგრამ ქსელი არ გათიშულა — როუტერებმა წამში იპოვეს შემოვლითი გზა (+95 მწმ, 6,400 კმ)!', '🌊 Primary undersea cable cut! Routers automatically detoured packets via backup fiber (+95ms, 6,400 km) with zero outage!'),
              blockedNodes: ['isp-sea'],
              metricsDelta: { ping: 149, hops: 11, km: 6400 },
            },
          },
        },
      ],
    },
  ],

  // =========================================================================
  // LEVEL 1 — 5. CLOUD, SERVERS & DATABASES
  // =========================================================================
  cloud: [
    {
      id: 'app-request',
      title: bi('რა ხდება „ღრუბელში“, როცა აპს ან ბანკს ხსნი', 'Inside the Cloud When You Use an App'),
      summary: bi('ახლო ასლი (CDN) → დატვირთვის გამანაწილებელი → სერვერი (ოფიციანტი) → მონაცემთა ბაზა.', 'Nearby CDN → Load Balancer → API Server (the Waiter) → Database inside a 24/7 Data Center.'),
      steps: [
        {
          id: 'edge-entry', duration: 3.3, focus: 'cdn-edge',
          title: bi('1. ახლო ასლი (CDN) და დატვირთვის გამანაწილებელი', '1. Nearby CDN Copy & Load Balancer'),
          narration: bi('სურათები და ვიდეო ახლო CDN საწყობიდან მოდის, ხოლო პირადი მოთხოვნა გამანაწილებელს შეჰყავს თავისუფალ სერვერთან.', 'Public images serve fast from a nearby CDN, while dynamic requests pass through the Load Balancer to a free server.'),
          flows: [{ from: 'cdn-edge', to: 'balancer', kind: 'up', rate: 18 }, { from: 'balancer', to: 'web-server', kind: 'cpu', rate: 20 }],
          activeNodes: { 'cdn-edge': 0.9, balancer: 1.0, 'web-server': 0.8 },
          metrics: { users: 1400, ms: 38, db: 100, status: 200 },
          whatIfHooks: {
            cdn: {
              narration: bi('⚡ CDN-მა სტატიკური ფაილები პირდაპირ ახლო ქალაქიდან 12 მწმ-ში დააბრუნა!', '⚡ Nearby CDN answered static files in 12ms right from a local edge node!'),
              metricsDelta: { ms: 12, status: 200 },
            },
            trafficSpike: {
              narration: bi('📈 მილიონი ადამიანი შემოვიდა ერთდროულად! გამანაწილებელი მონაცემთა ცენტრში ავტომატურად რთავს ახალ სერვერებს.', '📈 Traffic spike (9,400 req/s)! The Load Balancer distributes visitors across extra servers in the Data Center.'),
              flows: [{ from: 'datacenter', to: 'web-server', kind: 'live', rate: 26 }, { from: 'balancer', to: 'web-server', kind: 'cpu', rate: 28 }],
              metricsDelta: { users: 9400, ms: 115 },
            },
          },
        },
        {
          id: 'server-db', duration: 3.6, focus: 'database',
          title: bi('2. სერვერი ამოწმებს უფლებას და ეკითხება ბაზას', '2. Server Checks Permissions & Queries Database'),
          narration: bi('API სერვერი („ოფიციანტი“) ამოწმებს ვინ ხარ, იღებს ზუსტ ჩანაწერს მონაცემთა ბაზიდან და გიბრუნებს პასუხს კოდით 200 OK!', 'The API Server verifies your identity, fetches your exact record from the Database vault, and replies 200 OK!'),
          flows: [{ from: 'web-server', to: 'database', kind: 'write', rate: 18 }, { from: 'database', to: 'web-server', kind: 'read', rate: 20 }, { from: 'datacenter', to: 'database', kind: 'ram', rate: 12 }],
          activeNodes: { 'web-server': 1.0, database: 1.0, datacenter: 0.75 },
          metrics: { users: 1450, ms: 32, db: 100, status: 200 },
          whatIfHooks: {
            err500: {
              narration: bi('🚨 სერვერის შეცდომა (HTTP 500)! შენს ტელეფონს არაფერი სჭირს — სერვერზე მოხდა შეფერხება, ხოლო ბაზის ასლები მონაცემს უვნებლად ინახავს.', '🚨 Remote HTTP 500 error! Your own device is fine — a server process failed while database replicas keep data safe.'),
              errorNodes: ['web-server'],
              metricsDelta: { ms: 460, status: 500 },
            },
          },
        },
      ],
    },
    {
      id: 'cloud-scale-pro',
      pro: true,
      title: bi('Pro: Multi-Region Replicas & Zero-Downtime Failover', 'Pro: Multi-Region Replicas & Failover'),
      summary: bi('როგორ უძლებს Cloud არქიტექტურა რეგიონულ ავარიას და მაღალ დატვირთვას.', 'How production cloud architectures isolate database writes, read replicas, and edge caches.'),
      steps: [
        {
          id: 'edge-shield', duration: 3.4, focus: 'balancer',
          title: bi('1. Anycast CDN + L7 Reverse Proxy Rate-Limiting', '1. Anycast CDN + L7 Load Balancer'),
          narration: bi('Edge შრე ფილტრავს DDoS ნაკადს, ამოწმებს TLS 1.3 სესიას და აბალანსებს stateless API კონტეინერებს.', 'Anycast Edge absorbs burst traffic, terminates TLS 1.3, and routes requests across stateless containers.'),
          flows: [{ from: 'cdn-edge', to: 'balancer', kind: 'up', rate: 22 }, { from: 'balancer', to: 'web-server', kind: 'cpu', rate: 22 }],
          activeNodes: { 'cdn-edge': 1.0, balancer: 1.0, 'web-server': 0.9 },
          metrics: { users: 5200, ms: 19, db: 100, status: 200 },
        },
        {
          id: 'wal-replica', duration: 3.5, focus: 'datacenter',
          title: bi('2. Primary DB Transaction + WAL სარეზერვო რეპლიკაცია', '2. ACID Commit & Streaming WAL Replication'),
          narration: bi('ჩაწერა სრულდება Primary PostgreSQL-ში ACID ტრანზაქციით და სინქრონდება სარეზერვო კვანძებზე მონაცემთა ცენტრში.', 'Writes commit via ACID transactions and stream WAL logs to standby replicas for instant failover.'),
          flows: [{ from: 'web-server', to: 'database', kind: 'write', rate: 20 }, { from: 'datacenter', to: 'database', kind: 'live', rate: 22 }],
          activeNodes: { database: 1.0, datacenter: 1.0 },
          metrics: { users: 5400, ms: 24, db: 100, status: 200 },
        },
      ],
    },
  ],

  // =========================================================================
  // LEVEL 1 — 6. BROWSER (GATEWAY TO LEVEL-2 HTML / CSS / JS / WEBAPPS)
  // =========================================================================
  browser: [
    {
      id: 'build-page',
      title: bi('როგორ აწყობს ბრაუზერი ცოცხალ ვებ-გვერდს', 'How the Browser Assembles a Webpage'),
      summary: bi('მისამართი (URL) → HTML ჩონჩხი → CSS დიზაინი → JavaScript ინტერაქცია → ვებ-აპლიკაცია.', 'URL request → HTML structure → CSS design → JavaScript interactivity → full Web Application.'),
      steps: [
        {
          id: 'fetch-html', duration: 3.2, focus: 'html-node',
          title: bi('1. URL მოთხოვნა და HTML ჩონჩხის მოტანა', '1. URL Request & HTML Skeleton'),
          narration: bi('წერ მისამართს. ბრაუზერს მოაქვს HTML დოკუმენტი და აწყობს გვერდის ჩონჩხს: სათაურებს, ტექსტებს, სურათებსა და ღილაკებს.', 'You open a URL. The browser downloads HTML first to build the page’s structure: headings, paragraphs, images, and buttons.'),
          flows: [{ from: 'url-http', to: 'html-node', kind: 'down', rate: 20 }],
          activeNodes: { 'url-http': 0.9, 'html-node': 1.0 },
          metrics: { load: 95, fps: 60, tabs: 72, sec: 1 },
          whatIfHooks: {
            cacheHit: {
              narration: bi('⚡ ბრაუზერის ქეში! სურათები და სტილები უკვე შენახული დახვდა — გვერდი 28 მწმ-ში გაიხსნა!', '⚡ Browser Cache Hit! Saved assets loaded locally in 28ms!'),
              flows: [{ from: 'cookies-cache', to: 'html-node', kind: 'read', rate: 22 }],
              metricsDelta: { load: 28 },
            },
          },
        },
        {
          id: 'paint-css', duration: 3.3, focus: 'css-node',
          title: bi('2. CSS აცმევს ფერებს და მორგებულ დიზაინს', '2. CSS Applies Colors, Fonts & Layout'),
          narration: bi('ახლა ერთვება CSS: ალაგებს ბარათებს სვეტებად, არჩევს ფერებსა და შრიფტებს და არგებს გვერდს შენი ეკრანის ზომას.', 'CSS steps in next: styling colors, typography, and responsive grids fitted to your screen size.'),
          flows: [{ from: 'html-node', to: 'css-node', kind: 'read', rate: 20 }],
          activeNodes: { 'html-node': 0.8, 'css-node': 1.0 },
          metrics: { load: 130, fps: 60, tabs: 86, sec: 1 },
          whatIfHooks: {
            noCss: {
              narration: bi('🧱 CSS გამორთულია! დიზაინი გაქრა — დარჩა მხოლოდ შიშველი HTML ტექსტი თეთრ ფონზე (რომელიც მაინც სრულად იკითხება!).', '🧱 CSS disabled! Colors and columns vanish — leaving raw, readable HTML text from top to bottom!'),
              blockedNodes: ['css-node'],
              metricsDelta: { load: 60 },
            },
          },
        },
        {
          id: 'run-js-app', duration: 3.6, focus: 'js-node',
          title: bi('3. JavaScript, ქუქიები და თანამედროვე ვებ-აპი', '3. JavaScript, Cookies & Modern Web App'),
          narration: bi('JavaScript და React კომპონენტები აცოცხლებენ ღილაკებს, ჩატსა და კალათას, ხოლო Cookies იმახსოვრებს რომ შესული ხარ!', 'JavaScript and React components bring buttons, live search, and carts to life while Cookies remember your session!'),
          flows: [{ from: 'html-node', to: 'js-node', kind: 'cpu', rate: 18 }, { from: 'css-node', to: 'js-node', kind: 'gpu', rate: 16 }, { from: 'js-node', to: 'webapp-node', kind: 'write', rate: 18 }, { from: 'js-node', to: 'cookies-cache', kind: 'ram', rate: 14 }],
          activeNodes: { 'js-node': 1.0, 'webapp-node': 0.95, 'cookies-cache': 0.8 },
          metrics: { load: 165, fps: 60, tabs: 110, sec: 1 },
          whatIfHooks: {
            jsFrozen: {
              narration: bi('⚠️ ამ ტაბის JavaScript მძიმე ციკლში გაიჭედა! ღილაკები აღარ რეაგირებს და FPS 11-მდე დაეცა (ორჯერ დააკლიკე JS კვანძს შიგნით სანახავად!).', '⚠️ JavaScript froze in this tab! Buttons stop responding and FPS drops to 11 (double-click the JS node to inspect why inside Level 2!).'),
              errorNodes: ['js-node'], blockedNodes: ['webapp-node'],
              metricsDelta: { load: 890, fps: 11, tabs: 440 },
            },
          },
        },
      ],
    },
  ],

  // =========================================================================
  // LEVEL 1 — 7. CODE & SOFTWARE CREATION
  // =========================================================================
  code: [
    {
      id: 'idea-to-app',
      title: bi('როგორ იქცევა ადამიანის იდეა მუშა აპლიკაციად', 'How a Human Idea Becomes a Working App'),
      summary: bi('დიზაინი და ალგორითმი → კოდი და თარგმანი → ტესტირება → მუშა პროექტი.', 'Design & Algorithm → Code & Translation → Testing & Git → Working Application.'),
      steps: [
        {
          id: 'plan-algo', duration: 3.3, focus: 'algorithm',
          title: bi('1. ამოცანის გაგება და ალგორითმი (რეცეპტი)', '1. Problem Design & Step-by-Step Algorithm'),
          narration: bi('ყველაფერი იწყება კოდის გარეშე: ვარკვევთ რა სჭირდება ადამიანს და ვწერთ ზუსტ ნაბიჯ-ნაბიჯ წესებს — ალგორითმს.', 'Software starts before typing code: understanding the user’s problem and mapping out clear step-by-step rules.'),
          flows: [{ from: 'git-team', to: 'algorithm', kind: 'read', rate: 14 }, { from: 'algorithm', to: 'languages', kind: 'cpu', rate: 18 }],
          activeNodes: { 'git-team': 0.85, algorithm: 1.0, languages: 0.75 },
          metrics: { clarity: 98, bugs: 0, speed: 4, apps: 7 },
          whatIfHooks: {
            infLoop: {
              narration: bi('🔁 ალგორითმში დაგვავიწყდა გაჩერების პირობა! პროგრამა ერთსა და იმავე წრეზე უსასრულოდ ტრიალებს.', '🔁 Missing stop condition in the algorithm! The loop spins forever until halted.'),
              errorNodes: ['algorithm'], blockedNodes: ['projects-hub'],
              metricsDelta: { clarity: 42, bugs: 3, speed: 490 },
            },
          },
        },
        {
          id: 'translate-test', duration: 3.5, focus: 'bugs-test',
          title: bi('2. კოდის თარგმნა 0/1-ად და ბაგების შემოწმება', '2. Translating Code & Catching Bugs Early'),
          narration: bi('კომპილატორი/ძრავა კოდს მანქანურ ენაზე თარგმნის, ტესტები და Git ბრენჩი კი ამოწმებს, რომ არც ერთი შეცდომა არ გაიპაროს.', 'Translators turn human code into machine instructions while automated tests and Git review catch mistakes early.'),
          flows: [{ from: 'algorithm', to: 'bugs-test', kind: 'read', rate: 16 }, { from: 'languages', to: 'projects-hub', kind: 'write', rate: 18 }, { from: 'bugs-test', to: 'projects-hub', kind: 'gpu', rate: 18 }, { from: 'git-team', to: 'projects-hub', kind: 'live', rate: 16 }],
          activeNodes: { languages: 0.9, 'bugs-test': 1.0, 'projects-hub': 1.0 },
          metrics: { clarity: 97, bugs: 0, speed: 5, apps: 7 },
          whatIfHooks: {
            skipTests: {
              narration: bi('🐛 ტესტირება გამოვტოვეთ! AI-ს ან დეველოპერის დაწერილი კოდი ცარიელ მონაცემზე გატყდა — 5 ბაგი გაიპარა პროდუქტში!', '🐛 Skipped testing! Unchecked edge cases crashed on empty input — 5 bugs escaped to users!'),
              errorNodes: ['bugs-test', 'projects-hub'],
              metricsDelta: { clarity: 55, bugs: 5 },
            },
            gitBranch: {
              narration: bi('🌿 Git ბრენჩი იცავს მთავარ ვერსიას — ყველა ცვლილება ჯერ იზოლირებულად მოწმდება!', '🌿 Clean Git branch workflow keeps the main application 100% stable during experiments!'),
              metricsDelta: { clarity: 100, bugs: 0 },
            },
          },
        },
      ],
    },
  ],

  // =========================================================================
  // LEVEL 1 — 8. ARTIFICIAL INTELLIGENCE
  // =========================================================================
  ai: [
    {
      id: 'how-ai-answers',
      title: bi('როგორ კითხულობს შენს კითხვას და აგებს პასუხს AI', 'How AI Reads Your Question & Builds an Answer'),
      summary: bi('ტექსტის დაჭრა ტოკენებად → GPU ნეირონული ქსელი → ფაქტების გადამოწმება → ადამიანის გადაწყვეტილება.', 'Prompt → Tokens → GPU Neural Attention → Hallucination Check → Human Architect.'),
      steps: [
        {
          id: 'tokenize-prompt', duration: 3.3, focus: 'tokens',
          title: bi('1. კითხვა იჭრება ტოკენებად (რიცხვით კოორდინატებად)', '1. Splitting Your Prompt into Tokens'),
          narration: bi('შენი დაწერილი წინადადება იჭრება ტოკენებად და გადადის მნიშვნელობების სივრცეში, რომელიც მოდელმა წინასწარ ისწავლა.', 'Your sentence splits into tokens mapped into the vast pattern space learned during Training.'),
          flows: [{ from: 'human-ai', to: 'tokens', kind: 'input', rate: 18 }, { from: 'training', to: 'tokens', kind: 'read', rate: 14 }],
          activeNodes: { 'human-ai': 0.9, tokens: 1.0, training: 0.7 },
          metrics: { tokens: 72, ctx: 22, trust: 95, gpus: 68 },
          whatIfHooks: {
            longContext: {
              narration: bi('📚 საუბარი ძალიან გაიწელა და აირია (Context 96%) — მოდელს უჭირს მთავარ კითხვაზე ფოკუსირება და პასუხი ნელდება.', '📚 Context window 96% stuffed with noisy history — generation slows and focus drifts.'),
              blockedNodes: ['tokens'],
              metricsDelta: { tokens: 24, ctx: 96, trust: 72 },
            },
          },
        },
        {
          id: 'gpu-predict', duration: 3.6, focus: 'neural-gpu',
          title: bi('2. GPU ითვლის შემდეგ ტოკენს ნაბიჯ-ნაბიჯ', '2. GPUs Predict One Token at a Time'),
          narration: bi('ნეირონული ქსელი ათასობით GPU ბირთვზე ითვლის ყველაზე ლოგიკურ მომდევნო სიტყვის ნაწილს და ნაკადად გიწერს პასუხს.', 'The Neural Network weighs context across GPU matrices, streaming the answer one token after another.'),
          flows: [{ from: 'tokens', to: 'neural-gpu', kind: 'cpu', rate: 24 }, { from: 'neural-gpu', to: 'hallucination', kind: 'write', rate: 18 }, { from: 'hallucination', to: 'human-ai', kind: 'gpu', rate: 18 }],
          activeNodes: { 'neural-gpu': 1.0, hallucination: 0.9, 'human-ai': 0.9 },
          metrics: { tokens: 78, ctx: 28, trust: 94, gpus: 86 },
          whatIfHooks: {
            noGrounding: {
              narration: bi('⚠️ ჰალუცინაციის საფრთხე! მოდელმა ზუსტი წყარო არ იცოდა და დამაჯერებლად გამოიგონა დეტალი (სანდოობა დაეცა 42%-მდე!).', '⚠️ Hallucination! Without a real source document, the model guessed a plausible-sounding fake detail (reliability 42%)!'),
              errorNodes: ['hallucination'],
              metricsDelta: { trust: 42 },
            },
            withSearch: {
              narration: bi('✅ მოდელს მივაწოდეთ რეალური დოკუმენტი/ძებნა! პასუხი ზუსტ ფაქტებს ეყრდნობა (სანდოობა 99%).', '✅ Grounded with real source text! AI cites verified facts accurately (reliability 99%).'),
              metricsDelta: { trust: 99 },
            },
          },
        },
      ],
    },
  ],

  // =========================================================================
  // LEVEL 1 — 9. DIGITAL SECURITY & PRIVACY
  // =========================================================================
  security: [
    {
      id: 'safe-login',
      title: bi('ანგარიშზე უსაფრთხო შესვლა და თავდაცვა ხაფანგებისგან', 'Logging In Safely & Spotting Traps'),
      summary: bi('როგორ იცავს შენს პაროლს HTTPS ბოქლომი და 2FA მეორე გასაღები ფიშინგისა და ვირუსებისგან.', 'How the HTTPS padlock, unique passwords, and 2FA shield your account from phishing and malware.'),
      steps: [
        {
          id: 'check-site', duration: 3.3, focus: 'https-lock',
          title: bi('1. ნამდვილი მისამართის შემოწმება და HTTPS სეიფი', '1. Verify Domain & Lock the HTTPS Pipe'),
          narration: bi('ამოწმებ საიტის ზუსტ მისამართს. ბრაუზერი კრავს დაშიფრულ HTTPS არხს, რომ გზაში პაროლი ვერავინ დაინახოს.', 'You verify the real domain name; HTTPS encrypts the channel so routers along the way see only scrambled math.'),
          flows: [{ from: 'passwords-2fa', to: 'https-lock', kind: 'cpu', rate: 18 }, { from: 'https-lock', to: 'malware', kind: 'gpu', rate: 14 }],
          activeNodes: { 'https-lock': 1.0, 'passwords-2fa': 0.85 },
          metrics: { shield: 98, enc: 1, risk: 4 },
          whatIfHooks: {
            httpOpen: {
              narration: bi('🔓 დაუშიფრავი HTTP! საიტს ბოქლომი არ აქვს — საჯარო ქსელში გაგზავნილი ტექსტი ღია ბარათივით იკითხება (რისკი 82%)!', '🔓 Unencrypted HTTP! Without TLS encryption, anyone on shared public Wi-Fi can read transmitted passwords!'),
              errorNodes: ['https-lock'],
              metricsDelta: { shield: 28, risk: 82 },
            },
          },
        },
        {
          id: 'auth-2fa', duration: 3.5, focus: 'passwords-2fa',
          title: bi('2. უნიკალური პაროლი + მეორე გასაღები (2FA)', '2. Unique Password + Two-Factor Key (2FA)'),
          narration: bi('შეგყავს უნიკალური პაროლი და ადასტურებ ტელეფონის კოდით, ხოლო ჩაშენებული ანტივირუსი ბლოკავს უცნობ `.exe` ფაილებს.', 'Your unique password pairs with a second factor on your phone while OS security blocks untrusted downloads.'),
          flows: [{ from: 'passwords-2fa', to: 'https-lock', kind: 'cpu', rate: 20 }, { from: 'malware', to: 'https-lock', kind: 'read', rate: 14 }],
          activeNodes: { 'passwords-2fa': 1.0, 'https-lock': 0.9, malware: 0.8 },
          metrics: { shield: 99, enc: 1, risk: 3 },
          whatIfHooks: {
            phishingClick: {
              narration: bi('🎣 ყალბ ბმულზე (ფიშინგი) პაროლი ჩაიწერა! თავდამსხმელმა გაიგო პაროლი — სასწრაფოდ შეცვალე ის (და ჩართე 2FA, რომ მაინც ვერ შევიდეს!).', '🎣 Password entered on a fake phishing page! Attackers got the password — toggle 2FA on to stop them at the second lock!'),
              errorNodes: ['phishing', 'passwords-2fa'],
              flows: [{ from: 'phishing', to: 'passwords-2fa', kind: 'write', rate: 26 }],
              metricsDelta: { shield: 30, risk: 88 },
            },
            twoFactor: {
              narration: bi('🛡️ 2FA ფარი მუშაობს! პაროლიც რომ გაჟონოს, შენს ხელში არსებული ტელეფონის გარეშე ანგარიშში ვერავინ შედის.', '🛡️ 2FA holds firm! Even if a password leaks, attackers are stopped cold without your physical phone.'),
              metricsDelta: { shield: 99, risk: 4 },
            },
          },
        },
      ],
    },
  ],

  // =========================================================================
  // LEVEL 2 (INSIDE BROWSER) — DEEP WEB & FRONTEND ARCHITECTURE SCENARIOS
  // =========================================================================
  html: [
    {
      id: 'html-parse',
      title: bi('HTML პარსინგი: ტეგებიდან DOM და A11y ხემდე', 'HTML Parsing: Tags → DOM & Accessibility Tree'),
      summary: bi('როგორ კითხულობს ბრაუზერი HTML-ს და რა ხდება Blocking <script>-ის ან div-soup-ის დროს.', 'How streaming HTML builds the DOM & A11y trees, and what breaks with blocking scripts or missing image sizes.'),
      steps: [
        {
          id: 'tokenize', duration: 3.2, focus: 'parser',
          title: bi('1. პარსერი და <head> პასპორტი', '1. Streaming Parser & <head> Metadata'),
          narration: bi('პარსერი კითხულობს <!DOCTYPE html>-ს და <head>-ის UTF-8, viewport და SEO მეტა-ტეგებს.', 'The parser validates DOCTYPE, reads <head> UTF-8/viewport/SEO metadata, and streams tokens.'),
          flows: [{ from: 'parser', to: 'head', kind: 'read', rate: 16 }, { from: 'parser', to: 'dom', kind: 'write', rate: 18 }],
          activeNodes: { parser: 1.0, head: 0.9, dom: 0.6 },
          metrics: { parse: 16, nodes: 90, cls: 0.0, a11y: 98 },
          whatIfHooks: {
            blockScript: {
              narration: bi('⛔ Blocking <script> <head>-ში! HTML პარსერი გაიყინა JS-ის ჩამოტვირთვამდე — გამოიყენე `defer`!', '⛔ Blocking <script> halted HTML parsing completely — add `defer` so HTML keeps streaming!'),
              blockedNodes: ['parser', 'dom'], errorNodes: ['head'],
              metricsDelta: { parse: 320, nodes: 14 },
            },
          },
        },
        {
          id: 'dom-a11y', duration: 3.4, focus: 'dom',
          title: bi('2. DOM ხე, სემანტიკა და ფორმები/მედია', '2. DOM Tree, Semantics, Media & Forms'),
          narration: bi('სემანტიკური ტეგები აშენებს სუფთა DOM-სა და A11y ხეს, ხოლო ზომებმითითებული სურათები იცავს გვერდს ხტუნაობისგან (CLS 0.01).', 'Semantic landmarks populate the Accessibility Tree while dimensioned images keep Layout Shift near zero.'),
          flows: [{ from: 'parser', to: 'dom', kind: 'write', rate: 20 }, { from: 'dom', to: 'semantic', kind: 'gpu', rate: 18 }, { from: 'dom', to: 'forms-media', kind: 'up', rate: 16 }],
          activeNodes: { dom: 1.0, semantic: 0.95, 'forms-media': 0.9 },
          metrics: { parse: 22, nodes: 240, cls: 0.01, a11y: 99 },
          whatIfHooks: {
            divSoup: {
              narration: bi('⚠ ყველაფერი `<div>`-ებითაა აწყობილი! სქრინრიდერმა და SEO-მ დაკარგა ნავიგაციისა და ღილაკების მნიშვნელობა (A11y 48%).', '⚠ Div soup! Screen readers and search engines lost all semantic landmarks (A11y drops to 48%).'),
              errorNodes: ['semantic'],
              metricsDelta: { nodes: 780, a11y: 48 },
            },
            noImgSize: {
              narration: bi('⚠ სურათს `width`/`height` არ აქვს! გვიან ჩატვირთულმა ფოტომ ღილაკები ქვემოთ გადააგდო (CLS 0.34!).', '⚠ Missing image dimensions! Late-loading photo shifted text & buttons downward (CLS 0.34!).'),
              errorNodes: ['forms-media'],
              metricsDelta: { cls: 0.34 },
            },
          },
        },
      ],
    },
  ],

  css: [
    {
      id: 'render-60fps',
      title: bi('CSS ხატვის კონვეიერი: კასკადი → Layout → GPU 60fps', 'CSS Render Pipeline: Cascade → Layout → 60fps GPU'),
      summary: bi('შეადარე როგორ მუშაობს სუფთა GPU ანიმაცია (`transform`) და მძიმე Reflow (`width`/`top`).', 'Compare smooth GPU-composited `transform` motion against expensive CPU Layout reflows.'),
      steps: [
        {
          id: 'cascade-box', duration: 3.3, focus: 'layout',
          title: bi('1. კასკადი და Flex / Grid ყუთების დათვლა', '1. Cascade & Flexbox / Grid Geometry'),
          narration: bi('ბრაუზერი არკვევს გამარჯვებულ სტილებს და ითვლის თითოეული ყუთის ზომასა და პოზიციას ეკრანის ზომის მიხედვით.', 'The browser resolves Cascade rules and computes Flexbox/Grid box positions for the current viewport.'),
          flows: [{ from: 'cascade', to: 'layout', kind: 'cpu', rate: 18 }, { from: 'responsive', to: 'layout', kind: 'down', rate: 16 }],
          activeNodes: { cascade: 0.95, layout: 1.0, responsive: 0.85 },
          metrics: { fps: 60, layout: 2.1, paint: 4 },
          whatIfHooks: {
            important: {
              narration: bi('⚠ `!important` კონფლიქტი! სპეციფიკურობის ომი ართულებს კომპონენტების გადაფარვას.', '⚠ `!important` war! Escalating specificity locks styles against clean overrides.'),
              errorNodes: ['cascade'],
              metricsDelta: { layout: 6.4 },
            },
            mobile375: {
              narration: bi('📱 375px მობილური ეკრანი: Media და Container Queries სუფთად აწყობს 1-სვეტიან განლაგებას.', '📱 375px mobile viewport: Responsive rules reflow cards cleanly into a single touch-friendly column.'),
              metricsDelta: { fps: 60, layout: 1.9 },
            },
          },
        },
        {
          id: 'gpu-comp', duration: 3.4, focus: 'composite',
          title: bi('2. GPU Compositor ხატავს 60 კადრს წამში', '2. GPU Compositor Draws 60 Frames/Sec'),
          narration: bi('`transform` და `opacity` პირდაპირ GPU ფენებზე სრიალებს — Layout-ის ხელახალი დათვლა საჭირო აღარაა!', '`transform` and `opacity` animate directly on the GPU compositor without touching CPU Layout!'),
          flows: [{ from: 'layout', to: 'composite', kind: 'gpu', rate: 22 }],
          activeNodes: { layout: 0.7, composite: 1.0 },
          metrics: { fps: 60, layout: 1.4, paint: 5 },
          whatIfHooks: {
            reflow: {
              narration: bi('🚨 `width`/`top` ანიმაცია! ბრაუზერი იძულებულია წამში 60-ჯერ თავიდან დათვალოს მთელი გვერდის Layout — FPS დაეცა 18-მდე!', '🚨 Animating `width`/`top` forces full CPU Layout + Paint every frame — FPS crashes to 18!'),
              errorNodes: ['layout', 'composite'],
              metricsDelta: { fps: 18, layout: 29.5, paint: 28 },
            },
          },
        },
      ],
    },
  ],

  js: [
    {
      id: 'event-loop-cycle',
      title: bi('Event Loop მოქმედებაში: კლიკი, fetch() და 60fps', 'Event Loop in Action: Click, fetch() & 60fps'),
      summary: bi('როგორ ამუშავებს ერთნაკადიანი JS ასინქრონულ მოთხოვნებს ეკრანის გაყინვის გარეშე.', 'How single-threaded JS coordinates Call Stack, Web APIs, Promises, and Web Workers without freezing.'),
      steps: [
        {
          id: 'call-fetch', duration: 3.3, focus: 'stack',
          title: bi('1. Call Stack გადასცემს fetch()-ს Web API-ს', '1. Call Stack Hands fetch() to Web APIs'),
          narration: bi('ფუნქცია ეშვება Call Stack-ში, კითხულობს ობიექტს Heap-იდან, უშვებს `fetch()`-ს ბრაუზერის Web API-ში და სტეკი მაშინვე თავისუფლდება!', 'The handler runs on the Call Stack, starts `fetch()` in Browser Web APIs, and clears the Stack immediately!'),
          flows: [{ from: 'stack', to: 'heap', kind: 'ram', rate: 16 }, { from: 'stack', to: 'webapis', kind: 'up', rate: 20 }],
          activeNodes: { stack: 1.0, heap: 0.8, webapis: 0.9 },
          metrics: { stack: 3, micro: 1, block: 4 },
          whatIfHooks: {
            blockMain: {
              narration: bi('⛔ Main Thread გაიჭედა! მძიმე სინქრონულმა ციკლმა დაიკავა Call Stack (450 მწმ) — Event Loop ვერ ტრიალებს და კლიკები გაიყინა!', '⛔ Main Thread Blocked! Heavy synchronous loop locked the Call Stack for 450ms — freezing clicks and repaints!'),
              blockedNodes: ['stack', 'loop'], errorNodes: ['stack'],
              metricsDelta: { stack: 15, micro: 9, block: 450 },
            },
            workerOffload: {
              narration: bi('⚡ Web Worker ჩართულია! მძიმე გამოთვლა გადავიდა პარალელურ ბირთვზე — Main Thread სრულიად თავისუფალია (3 მწმ)!', '⚡ Offloaded to Web Worker! Heavy math runs on a parallel CPU thread while Main Thread stays silky smooth (3ms)!'),
              flows: [{ from: 'stack', to: 'workers', kind: 'live', rate: 22 }, { from: 'workers', to: 'loop', kind: 'read', rate: 18 }],
              activeNodes: { workers: 1.0, stack: 0.6, loop: 0.9 },
              metricsDelta: { stack: 2, block: 3 },
            },
          },
        },
        {
          id: 'loop-turn', duration: 3.5, focus: 'loop',
          title: bi('2. Event Loop ატარებს Promise-ს და ანახლებს DOM-ს', '2. Event Loop Drains Promises & Updates DOM'),
          narration: bi('სერვერის პასუხი ბრუნდება Event Loop-ით, სრულდება `await` კოდი და ეკრანი რბილად ახლდება.', 'When data arrives, the Event Loop runs the Promise continuation on the Stack and repaints cleanly.'),
          flows: [{ from: 'webapis', to: 'loop', kind: 'down', rate: 20 }, { from: 'loop', to: 'stack', kind: 'cpu', rate: 20 }],
          activeNodes: { loop: 1.0, stack: 0.9, webapis: 0.8 },
          metrics: { stack: 2, micro: 2, block: 6 },
          whatIfHooks: {
            blockMain: {
              narration: bi('⛔ სტეკი ისევ დაკავებულია — პასუხები რიგში იცდის!', '⛔ Call Stack still locked — async callbacks wait helplessly in queue!'),
              blockedNodes: ['stack', 'loop'], errorNodes: ['stack'],
              metricsDelta: { stack: 15, micro: 11, block: 450 },
            },
            waterfall: {
              narration: bi('🐢 3 დამოუკიდებელი `await` რიგ-რიგობით გაეშვა (Waterfall) — `Promise.all` 3-ჯერ ააჩქარებდა!', '🐢 Sequential await waterfall! `Promise.all` would fetch all three resources concurrently 3× faster.'),
              metricsDelta: { block: 95 }, speedMult: 0.55,
            },
          },
        },
      ],
    },
  ],

  webapp: [
    {
      id: 'modern-app-flow',
      title: bi('React + TypeScript + Query + Next.js სრული ციკლი', 'Modern Web App Flow: TS → React → Query → SSR'),
      summary: bi('როგორ მუშაობს კომპონენტური ვებ-აპლიკაცია სტატიკური ტიპებითა და ჭკვიანი ქეშით.', 'How TypeScript contracts, React components, TanStack Query cache, and Next.js SSR/RSC work together.'),
      steps: [
        {
          id: 'ts-build', duration: 3.3, focus: 'ts-vite',
          title: bi('1. TypeScript ამოწმებს კონტრაქტს, Vite კრავს აპს', '1. TypeScript Verifies Contracts & Vite Bundles'),
          narration: bi('კოდის გაშვებამდე TypeScript ამოწმებს მონაცემთა ტიპებს, რათა `undefined` შეცდომები მომხმარებლამდე არ მივიდეს.', 'Before code ever runs, TypeScript verifies component props and API types while Vite hot-updates modules.'),
          flows: [{ from: 'ts-vite', to: 'components', kind: 'write', rate: 20 }],
          activeNodes: { 'ts-vite': 1.0, components: 0.85 },
          metrics: { renders: 3, qcache: 88, caught: 99 },
          whatIfHooks: {
            useAny: {
              narration: bi('🚨 `any`-მ გამორთო TypeScript-ის ფარი! არასწორი ველი გაიპარა და კომპონენტი გატყდა მომხმარებლის ბრაუზერში!', '🚨 `any` disabled TypeScript’s shield! A mismatched field slipped past compile time and crashed in the browser!'),
              errorNodes: ['ts-vite', 'components'],
              metricsDelta: { caught: 22 },
            },
          },
        },
        {
          id: 'react-cache', duration: 3.5, focus: 'components',
          title: bi('2. React State, TanStack Query ქეში და Next.js SSR', '2. React Reconciliation, Query Cache & SSR'),
          narration: bi('TanStack Query და Next.js აწვდიან მონაცემს სერვერიდან და ქეშიდან, React კი ანახლებს მხოლოდ შეცვლილ 3 კომპონენტს!', 'Server data streams via Next.js & Query Cache while React Fiber re-renders only the 3 components that actually changed!'),
          flows: [{ from: 'components', to: 'router-query', kind: 'cpu', rate: 18 }, { from: 'router-query', to: 'ssr-fullstack', kind: 'up', rate: 16 }, { from: 'ssr-fullstack', to: 'components', kind: 'down', rate: 20 }],
          activeNodes: { components: 1.0, 'router-query': 0.9, 'ssr-fullstack': 0.9 },
          metrics: { renders: 3, qcache: 92, caught: 99 },
          whatIfHooks: {
            ctxStorm: {
              narration: bi('🔥 Context Re-render შტორმი! არასტაბილურმა ობიექტმა 42 კომპონენტი ტყუილად გადახატა ერთ კლიკზე!', '🔥 Context Re-render Storm! A fresh object reference forced 42 components to re-render needlessly!'),
              errorNodes: ['components'],
              metricsDelta: { renders: 42 },
            },
            rsc: {
              narration: bi('⚡ Next.js RSC რეჟიმი: სერვერულმა კომპონენტებმა მზა UI პირდაპირ გამოგზავნეს — კლიენტზე მხოლოდ 1 კუნძული განახლდა!', '⚡ Next.js Server Components streamed pre-rendered UI — only 1 interactive client island needed hydration!'),
              metricsDelta: { renders: 1, qcache: 97 },
            },
          },
        },
      ],
    },
  ],
};
