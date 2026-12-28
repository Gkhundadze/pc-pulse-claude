import academy from './academy-index.json' with { type: 'json' };

const bi = (ka, en) => ({ ka, en });
const list = pairs => ({ ka: pairs.map(p => p[0]), en: pairs.map(p => p[1]) });

// Multi-Level (Level 0 -> Level 1 -> Level 2) Digital World Atlas:
// Expands original PC Pulse for complete beginners (zero prior computer background),
// while preserving Pro depth & supplementary Frontend Academy materials.
export const WORLDS = {
  // =========================================================================
  // LEVEL 0: ORIGINAL PC PULSE SCENE EXPANDED FOR COMPLETE BEGINNERS
  // =========================================================================
  macro: {
    id: 'macro',
    parent: null,
    layout: 'macro',
    title: bi('შენი კომპიუტერი და ციფრული სამყარო', 'Your Computer & the Digital World'),
    subtitle: bi('ცენტრში კომპიუტერია, გვერდით როუტერი, უკან დედამიწა (ინტერნეტი), ირგვლივ კი პროგრამები', 'Your computer in the center, router beside it, Earth (internet) behind, and programs around it'),
    summary: bi(
      'ყველაფერი, რაც ეკრანზე ჩანს, მარტივი ნაწილებისგან შედგება. დააჭირე ნებისმიერ ნივთს ასახსნელად, ან ორჯერ დააკლიკე („შედი შიგნით“), რომ კამერით მის შიდა სამყაროში ჩახვიდე.',
      'Everything digital is built from understandable parts. Click anything to read what it does in plain words, or double-click ("Enter inside") to fly into its inner 3D world.',
    ),
    camera: { pos: [0, 9.4, 26.2], at: [0, 1.9, -1.4] },
    ring: { rx: 4.72, rz: 3.5, y: 0.62 },
    metrics: [
      { id: 'cpu', label: bi('პროცესორის მუშაობა', 'Processor Work'), unit: '%', color: 'cpu', base: 18, max: 100, warn: 82 },
      { id: 'ram', label: bi('სამუშაო მაგიდა (RAM)', 'Desk Space (RAM)'), unit: '%', color: 'ram', base: 36, max: 100, warn: 85 },
      { id: 'net', label: bi('ინტერნეტის სისწრაფე', 'Internet Response'), unit: 'მწმ', color: 'down', base: 28, max: 600, warn: 240 },
      { id: 'fps', label: bi('ეკრანის სირბილე', 'Screen Smoothness'), unit: 'კადრი', color: 'read', base: 60, max: 60, warnBelow: 35 },
    ],
    nodes: [
      {
        id: 'hardware', enterWorld: 'hardware', kind: 'laptop', color: '#f9cc21', pos: [0, 0.4, 0], radius: 1.1,
        title: bi('კომპიუტერი შიგნიდან', 'Inside the Computer'),
        role: bi('დედაპლატა · პროცესორი · 0 და 1 · ეკრანი', 'Motherboard · Processor · 0 and 1 · Screen'),
        mentalModel: bi(
          'კომპიუტერი ჯადოქრობა არ არის — ეს არის ელექტრული დაფა, რომელიც სინათლის სისწრაფით სულ 4 საქმეს აკეთებს: იღებს შენს შეხებას (Input), იმახსოვრებს, ითვლის მარტივ წესებს და გიხატავს პასუხს ეკრანზე (Output).',
          'A computer is not magic — it is a circuit board doing four simple jobs at lightning speed: taking Input, Remembering, Computing tiny rules, and drawing Output on your screen.',
        ),
        aiEra: {
          tradeoffs: list([
            ['პროცესორი (CPU) არის ტვინი, რომელიც ბრძანებებს ასრულებს; ვიდეობარათი (GPU) — მხატვარი, რომელიც მილიონობით წერტილს (პიქსელს) აფერადებს.', 'The Processor (CPU) is the brain following instructions; the Graphics Card (GPU) is the painter coloring millions of screen pixels.'],
            ['შიგნით ყველაფერი მხოლოდ დენის ორი მდგომარეობაა: ჩართული (1) და გამორთული (0).', 'Underneath, everything is just two electrical states: current on (1) and current off (0).'],
          ]),
          watchOut: list([
            ['კომპიუტერის გადახურება და მტვრით სავსე ვენტილატორი აიძულებს პროცესორს ძალა გაანახევროს.', 'Heat is electronics’ enemy — blocked vents force the processor to slow itself down.'],
          ]),
          checkAi: list([
            ['შედი შიგნით, რომ ნახო როგორ იქცევა დენი ასოებად, ფოტოებად და ხმად!', 'Enter inside to see how electricity turns into Georgian letters, photos, and sound!'],
          ]),
        },
        lessons: ['computer-hardware-boot.html', 'binary-data-representation.html'],
      },
      {
        id: 'memory', enterWorld: 'memory', kind: 'ram', color: '#58eec6', pos: [-3.5, 1.15, 4.3], radius: 0.74,
        title: bi('მეხსიერება და ფაილები', 'Memory & Files'),
        role: bi('სამუშაო მაგიდა (RAM) · საწყობი (SSD) · საქაღალდეები', 'Work Desk (RAM) · Warehouse (SSD) · Folders'),
        mentalModel: bi(
          'კომპიუტერს ორი სხვადასხვა „მეხსიერება“ აქვს: 1) სწრაფი სამუშაო მაგიდა (RAM) — სადაც მხოლოდ ახლა გახსნილი პროგრამები აწყვია და გამორთვისას სუფთავდება; 2) დიდი საწყობი (SSD დისკი) — სადაც შენი ფოტოები და ფაილები წლობით ინახება.',
          'Computers have two kinds of memory: 1) RAM is your fast work desk (cleared when powered off); 2) SSD Disk is your permanent warehouse where photos and files stay for years.',
        ),
        aiEra: {
          tradeoffs: list([
            ['RAM 1000-ჯერ უფრო სწრაფია ვიდრე დისკი, მაგრამ ბევრად პატარაა — ამიტომ ბევრი გახსნილი პროგრამა მაგიდას ავსებს.', 'RAM is 1000× faster than storage but smaller — opening 40 heavy tabs crowds the desk.'],
          ]),
          watchOut: list([
            ['„მეხსიერება გამევსო“ — ხალხი ხშირად ურევს დისკის გავსებას (ფოტოების ადგილი აღარაა) და RAM-ის გავსებას (კომპიუტერი შენელდა).', 'People say "out of memory" for two different things: full SSD (cannot save files) vs full RAM (apps slow down).'],
          ]),
          checkAi: list([
            ['მნიშვნელოვანი ფაილები ყოველთვის ორ ადგილას შეინახე: კომპიუტერშიც და ღრუბელშიც (Backup).', 'Keep irreplaceable files in two places: on your drive and backed up in the cloud.'],
          ]),
        },
        lessons: ['computer-hardware-boot.html', 'operating-systems-processes.html'],
      },
      {
        id: 'os', enterWorld: 'os', kind: 'kernel', color: '#3fdc7f', pos: [-5.2, 1.6, 1.5], radius: 0.76,
        title: bi('ოპერაციული სისტემა (OS)', 'Operating System (OS)'),
        role: bi('Windows · macOS · Linux · Android · iOS', 'Windows · macOS · Linux · Android · iOS'),
        mentalModel: bi(
          'ოპერაციული სისტემა არის მთავარი დირიჟორი რკინასა და პროგრამებს შორის. მის გარეშე კომპიუტერი უბრალოდ ჩამქრალი მეტალია. ის ანაწილებს პროცესორის დროს, ხატავს ფანჯრებს და არ აძლევს ერთ პროგრამას უფლებას სხვა დააზიანოს.',
          'The Operating System is the conductor standing between raw hardware and your apps. It shares CPU time fairly, draws windows, and keeps apps safely isolated from one another.',
        ),
        aiEra: {
          tradeoffs: list([
            ['ყველა გახსნილი პროგრამა ცალკე „ყუთში“ (პროცესში) მუშაობს — თუ ერთი გაიჭედა, შეგიძლია მხოლოდ ის დახურო.', 'Every running app lives in an isolated box (process) — if one freezes, the rest of the computer stays safe.'],
          ]),
          watchOut: list([
            ['სისტემის განახლებების (Updates) წლობით გადადება ღიად ტოვებს უსაფრთხოების ხვრელებს.', 'Skipping OS updates leaves known security doors unlocked.'],
          ]),
          checkAi: list([
            ['შედი შიგნით და ნახე როგორ ელაპარაკება პროგრამა რკინას სისტემის გავლით!', 'Enter inside to see how apps talk to hardware through the OS Kernel!'],
          ]),
        },
        lessons: ['operating-systems-processes.html'],
      },
      {
        id: 'browser', enterWorld: 'browser', kind: 'browser', color: '#4aa3ff', pos: [0, 1.1, 5.1], radius: 0.82,
        title: bi('ბრაუზერი და ვებ-საიტები', 'Web Browser & Websites'),
        role: bi('Chrome · Safari · როგორ იხატება ნებისმიერი საიტი', 'Chrome · Safari · How Websites Come Alive'),
        mentalModel: bi(
          'ბრაუზერი შენი მთავარი ფანჯარაა ციფრულ სამყაროში. როცა მისამართს წერ, ბრაუზერს სერვერიდან მოაქვს ტექსტური ინსტრუქციები (HTML, CSS, JavaScript) და წამის მეათედში შენს თვალწინ აწყობს ცოცხალ გვერდს.',
          'The browser is your window to the web. When you open a link, it fetches plain text blueprints (HTML, CSS, JavaScript) and assembles an interactive page in milliseconds.',
        ),
        aiEra: {
          tradeoffs: list([
            ['ინტერნეტი არის გზები და კაბელები; ვები (Web) კი — ამ გზებით მოსული გვერდები და აპლიკაციები.', 'The Internet is the physical roads and cables; the Web is the world of pages and apps traveling over them.'],
          ]),
          watchOut: list([
            ['ყველა გახსნილი ტაბი ცალკე პატარა კომპიუტერივით მოიხმარს მეხსიერებას (RAM).', 'Each open browser tab runs its own isolated mini-program in RAM.'],
          ]),
          checkAi: list([
            ['შედი ბრაუზერის შიგნით — იქიდან კიდევ უფრო ღრმად შეგიძლია ჩახვიდე HTML, CSS, JS და ვებ-აპების სამყაროში!', 'Enter the Browser — and from inside it, dive a second level deeper into HTML, CSS, JS, and Web Apps!'],
          ]),
        },
        lessons: ['web-fundamentals.html', 'html-basics.html', 'css-basics.html', 'javascript-basics.html'],
      },
      {
        id: 'code', enterWorld: 'code', kind: 'box', color: '#a4e04a', pos: [3.5, 1.15, 4.3], radius: 0.74,
        title: bi('პროგრამები და კოდი', 'Programs & Code'),
        role: bi('როგორ იქმნება აპლიკაციები · ალგორითმი · გუნდი', 'How Software Is Built · Algorithms · Teams'),
        mentalModel: bi(
          'კომპიუტერი თვითონ ვერაფერს იგონებს — მას უკიდურესად ზუსტი რეცეპტი (ალგორითმი) სჭირდება. პროგრამირების ენა ადამიანის გასაგები ტექსტია, რომელსაც სპეციალური თარჯიმანი რკინის 0-ებად და 1-ებად აქცევს.',
          'Computers cannot guess — they follow exact step-by-step recipes called algorithms. Programming languages let humans write clear intent that translators turn into 0s and 1s.',
        ),
        aiEra: {
          tradeoffs: list([
            ['დღეს კოდის წერაში AI გვეხმარება, მაგრამ სისტემის დაგეგმვა, არქიტექტურა და შემოწმება ადამიანის ხედვას მოითხოვს.', 'Today AI helps type code, making human architecture, problem definition, and verification more important than ever.'],
          ]),
          watchOut: list([
            ['ერთი პატარა ლოგიკური უზუსტობა („ბაგი“) კომპიუტერს ზუსტად იმ არასწორ ბრძანებას შეასრულებინებს, რაც დაუწერე.', 'A computer does literally what it is told, not what you meant — that gap is a "bug".'],
          ]),
          checkAi: list([
            ['შედი შიგნით და ნახე როგორ იქცევა იდეა რეალურ მუშა აპლიკაციად (და გაუშვი 7 სასწავლო პროექტი!).', 'Enter inside to see how an idea becomes working software — and try 7 live mini-apps!'],
          ]),
        },
        lessons: ['how-code-runs.html', 'it-ecosystem-roles.html', 'design-thinking-intro.html'],
      },
      {
        id: 'ai', enterWorld: 'ai', kind: 'atom', color: '#c58bff', pos: [5.2, 1.6, 1.5], radius: 0.78,
        title: bi('ხელოვნური ინტელექტი (AI)', 'Artificial Intelligence (AI)'),
        role: bi('როგორ სწავლობს და პასუხობს ChatGPT / Claude', 'How Modern AI Learns & Thinks'),
        mentalModel: bi(
          'თანამედროვე AI არც ცოცხალი არსებაა და არც უბრალო საძიებო ბაზა: ის მილიარდობით ტექსტზე გაწვრთნილი მათემატიკური მოდელია, რომელიც GPU-ების უზარმაზარი ძალით ითვლის, რომელი სიტყვა ან მოქმედებაა ყველაზე ლოგიკური შემდეგი ნაბიჯი.',
          'Modern AI is neither a conscious person nor a fixed database: it is a mathematical pattern engine trained on vast human knowledge, using massive GPUs to predict the most coherent next tokens.',
        ),
        aiEra: {
          tradeoffs: list([
            ['AI წამებში ამუშავებს უზარმაზარ ინფორმაციას, მაგრამ შეიძლება დამაჯერებლად შეთხზას არარსებული ფაქტი (ჰალუცინაცია).', 'AI synthesizes information in seconds, yet can confidently invent plausible-sounding falsehoods (hallucinations).'],
          ]),
          watchOut: list([
            ['პირადი პაროლების ან საიდუმლო დოკუმენტების დაუფიქრებლად ჩაყრა უცხო AI ჩატში.', 'Never paste private passwords or confidential secrets into untrusted AI chats.'],
          ]),
          checkAi: list([
            ['საუკეთესო შედეგი მიიღება მაშინ, როცა ადამიანი სვამს ზუსტ კონტექსტს და ამოწმებს პასუხს.', 'Clear human context + critical verification unlocks AI’s real power.'],
          ]),
        },
        lessons: ['it-ecosystem-roles.html'],
      },
      {
        id: 'security', enterWorld: 'security', kind: 'shield', color: '#ff4f9a', pos: [-5.0, 2.4, -2.6], radius: 0.74,
        title: bi('უსაფრთხოება და დაცვა', 'Security & Privacy'),
        role: bi('დაშიფვრა · პაროლები · ვირუსები · ფიშინგი', 'Encryption · Passwords · Malware · Phishing'),
        mentalModel: bi(
          'როცა ინტერნეტში მესიჯს ან ბარათის ნომერს აგზავნი, ის ათობით უცხო როუტერს გაივლის. დაშიფვრა (HTTPS) შენს მონაცემს სეიფში კეტავს, რომ გზაში ვერავინ წაიკითხოს.',
          'Your messages pass through dozens of routers owned by strangers. Encryption (HTTPS) locks your data inside a mathematical safe only the recipient can open.',
        ),
        aiEra: {
          tradeoffs: list([
            ['2-ფაქტორიანი დაცვა (2FA) 10 წამს გართმევს, მაგრამ მოპარული პაროლის შემთხვევაშიც გიცავს.', 'Two-factor authentication (2FA) adds 5 seconds at login while stopping 99% of account takeovers.'],
          ]),
          watchOut: list([
            ['ჰაკერების 90% სისტემას კი არ ტეხავს, არამედ ადამიანს ატყუებს ყალბი ბმულით (ფიშინგი)!', 'Most attacks trick humans with fake login links (phishing) rather than breaking math.'],
          ]),
          checkAi: list([
            ['შედი შიგნით და ნახე როგორ მუშაობს ბოქლომი ბრაუზერში და როგორ ამოვიცნოთ საფრთხე.', 'Enter inside to see how browser encryption locks work and how to spot traps.'],
          ]),
        },
        lessons: ['web-fundamentals.html', 'react-supabase-auth.html'],
      },
      {
        id: 'router-net', enterWorld: 'internet', kind: 'router', color: '#7ea6ff', pos: [4.9, 1.55, -3.5], radius: 0.72,
        title: bi('როუტერი და ინტერნეტის გზა', 'Home Router & Internet Path'),
        role: bi('Wi-Fi · კაბელი · პროვაიდერი · პაკეტები', 'Wi-Fi · Cable · ISP · Packets'),
        mentalModel: bi(
          'სახლის როუტერი შენი ბინის ციფრული კარიბჭეა: კომპიუტერისა და ტელეფონის სიგნალს ჰაერით (Wi-Fi) ან კაბელით იღებს და ქუჩის ოპტიკურ ხაზში — პროვაიდერთან აგზავნის.',
          'Your home router is the front gate: it gathers Wi-Fi and cable traffic from your devices and sends it down the street fiber to your Internet Provider.',
        ),
        aiEra: {
          tradeoffs: list([
            ['Wi-Fi კომფორტულია მოძრაობისას, მაგრამ კედლები ასუსტებს; კაბელი (Ethernet) ყოველთვის უფრო სწრაფი და სტაბილურია.', 'Wi-Fi is convenient but weakened by thick walls; an Ethernet cable is rock-steady.'],
          ]),
          watchOut: list([
            ['„Wi-Fi მაქვს, მაგრამ ინტერნეტი არა“ — როუტერთან დაკავშირებული ხარ, მაგრამ პროვაიდერის გარე ხაზია გათიშული.', '"Connected to Wi-Fi, no internet" simply means the link to your router works, while the street line out is down.'],
          ]),
          checkAi: list([
            ['შედი შიგნით და გაჰყევი ერთ პაკეტს თბილისიდან ზღვის ფსკერის კაბელებით სხვა კონტინენტამდე!', 'Enter inside to follow a single packet across undersea cables from Tbilisi to the world!'],
          ]),
        },
        lessons: ['web-fundamentals.html'],
      },
      {
        id: 'cloud', enterWorld: 'cloud', kind: 'globe', color: '#42acd2', pos: [0, 3.1, -16.5], radius: 4.2,
        title: bi('სერვერები და „ღრუბელი“ (Cloud)', 'Servers & "The Cloud"'),
        role: bi('დედამიწის ქსელი · მონაცემთა ცენტრები · ბაზები', 'Global Network · Data Centers · Databases'),
        mentalModel: bi(
          '„ღრუბელი“ ცაში არ არის! როცა ფოტოს Google Drive-ში ინახავ ან Instagram-ს სქროლავ, შენ სინამდვილეში უკავშირდები უზარმაზარ შენობას (Data Center) ფრანკფურტში ან ამერიკაში, სადაც ათასობით უეკრანო კომპიუტერი — სერვერი — 24 საათი მუშაობს.',
          '"The Cloud" is not in the sky! It is giant cooled buildings (Data Centers) around the Earth filled with thousands of screenless computers — servers — running 24/7.',
        ),
        aiEra: {
          tradeoffs: list([
            ['ღრუბელში შენახული ფაილი ნებისმიერი მოწყობილობიდან გეხსნება, მაგრამ ინტერნეტსა და ანგარიშის დაცვას საჭიროებს.', 'Cloud data is reachable from any device, even if your laptop breaks, provided you have internet and strong auth.'],
          ]),
          watchOut: list([
            ['სერვერი შეიძლება დროებით გადაიტვირთოს ან გაითიშოს — ამიტომ დიდი სერვისები ასლებს რამდენიმე ქვეყანაში ინახავენ.', 'Single servers can fail — major services replicate data across multiple cities and continents.'],
          ]),
          checkAi: list([
            ['შედი დედამიწის კვანძში და ნახე როგორ მუშაობს სერვერი, მონაცემთა ბაზა და CDN!', 'Enter the Earth node to explore Data Centers, APIs, Databases, and CDNs up close!'],
          ]),
        },
        lessons: ['how-code-runs.html', 'web-fundamentals.html', 'deployment.html'],
      },
    ],
    links: [
      ['hardware', 'memory', 'ram'], ['hardware', 'os', 'cpu'], ['os', 'browser', 'read'],
      ['os', 'code', 'write'], ['browser', 'router-net', 'up'], ['router-net', 'cloud', 'up'],
      ['cloud', 'router-net', 'down'], ['router-net', 'browser', 'down'],
      ['browser', 'ai', 'live'], ['security', 'browser', 'gpu'], ['hardware', 'router-net', 'up'],
    ],
  },

  // =========================================================================
  // LEVEL 1 — 1. INSIDE THE COMPUTER (MOTHERBOARD, CPU, 0 & 1, PIXELS, BOOT)
  // =========================================================================
  hardware: {
    id: 'hardware',
    parent: 'macro',
    layout: 'machine',
    title: bi('კომპიუტერი შიგნიდან: დენიდან ეკრანამდე', 'Inside the Computer: Electricity to Screen'),
    subtitle: bi('დედაპლატა, ტრანზისტორები (0 და 1), პროცესორი, ვიდეობარათი და ჩართვის საიდუმლო', 'Motherboard, Transistors (0 & 1), Processor, Graphics Card & Power-On'),
    summary: bi(
      'შუაში ნამდვილი დედაპლატაა. ნახე როგორ იღვიძებს კომპიუტერი ჩართვისას და როგორ აქცევს ჩვეულებრივ დენს ქართულ ტექსტად, ფოტოდ და ხმად.',
      'A detailed motherboard stands in the center. Watch how pressing Power wakes the machine and turns electricity into text, images, and sound.',
    ),
    camera: { pos: [0, 7.6, 17.8], at: [0, 1.0, -0.2] },
    ring: { rx: 4.5, rz: 3.3, y: 0.55 },
    metrics: [
      { id: 'cpu', label: bi('პროცესორის დატვირთვა', 'CPU Load'), unit: '%', color: 'cpu', base: 22, max: 100, warn: 85 },
      { id: 'gpu', label: bi('ეკრანის ხატვა (GPU)', 'GPU Drawing'), unit: '%', color: 'gpu', base: 24, max: 100, warn: 85 },
      { id: 'temp', label: bi('ტემპერატურა', 'Temperature'), unit: '°C', color: 'up', base: 48, max: 105, warn: 85 },
      { id: 'boot', label: bi('მზადყოფნა', 'Boot Time'), unit: 'მწმ', color: 'read', base: 120, max: 1000, warn: 600 },
    ],
    nodes: [
      {
        id: 'electricity', kind: 'binary', color: '#42acd2', pos: [-5.4, 1.7, 1.5], radius: 0.76,
        title: bi('რატომ 0 და 1? (ტრანზისტორები)', 'Why 0 and 1? (Transistors)'),
        role: bi('მიკრო-ჩამრთველები · დენი არის = 1, არაა = 0', 'Micro-Switches · Voltage On = 1, Off = 0'),
        mentalModel: bi('ოთახის ნათურის ჩამრთველივით, კომპიუტერის ჩიპში მილიარდობით უხილავი ჩამრთველია — ტრანზისტორი. 10 სხვადასხვა ძაბვის გარჩევა შეცდომებს გამოიწვევდა, ამიტომ კომპიუტერი მხოლოდ ორ უტყუარ სიგნალს იყენებს: დენი არ გადის (0) და დენი გადის (1).', 'Like a light switch, a chip holds billions of tiny switches called transistors. Two states — off (0) and on (1) — are fast and immune to electrical noise.'),
        aiEra: {
          tradeoffs: list([['ერთი 0 ან 1 არის „ბიტი“ (Bit); 8 ბიტი ერთად ქმნის 1 „ბაიტს“ (Byte — 256 შესაძლო კომბინაცია).', 'A single 0 or 1 is a Bit; 8 bits together form 1 Byte (256 combinations).']]),
          watchOut: list([['ინტერნეტის სიჩქარე იზომება ბიტებში (Mbps), ფაილის ზომა კი ბაიტებში (MB) — 8-ჯერ სხვაობაა!', 'Internet speeds use bits (Mbps), while file sizes use Bytes (MB) — an 8× difference!']]),
          checkAi: list([['მარტივი ლოგიკური კარიბჭეებით (AND, OR, NOT) იგება ნებისმიერი მათემატიკა.', 'Combining tiny AND, OR, and NOT gates lets silicon add, compare, and decide.']]),
        },
        lessons: ['binary-data-representation.html'],
      },
      {
        id: 'encoding', kind: 'layers', color: '#c58bff', pos: [-2.8, 2.3, -3.2], radius: 0.74,
        title: bi('ტექსტი, ფოტო და ხმა რიცხვებში', 'Text, Photos & Sound as Numbers'),
        role: bi('UTF-8 ქართული ასოები · RGB პიქსელები', 'UTF-8 Georgian Letters · RGB Pixels'),
        mentalModel: bi('როცა ყველაფერი რიცხვია, შეთანხმების ცხრილი (UTF-8) ამბობს, რომელი რიცხვი რომელი ასოა (მაგ. „ა“ = 3 ბაიტი). ეკრანის ყოველი წერტილი (პიქსელი) კი 3 ნათურის ნაზავია: წითელი, მწვანე და ლურჯი (RGB).', 'Lookup tables like UTF-8 map numbers to letters (including Georgian script), while every screen pixel blends three numbers: Red, Green, and Blue (RGB).'),
        aiEra: {
          tradeoffs: list([['შეკუმშული ფორმატები (WebP ფოტო, MP3 ხმა) 10-ჯერ ამცირებს ფაილს ხარისხის შესამჩნევი დაკარგვის გარეშე.', 'Smart compression (WebP images, MP3 audio) shrinks files 10× without noticeable loss.']]),
          watchOut: list([['თუ პროგრამამ არ იცის რომ ტექსტი UTF-8-ა, ქართული ასოების ნაცვლად უცნაურ სიმბოლოებს აჩვენებს.', 'Without UTF-8 encoding, Georgian text scrambles into unreadable symbols.']]),
          checkAi: list([['ხმაც რიცხვებია: ჰაერის რხევა წამში 44,100-ჯერ იზომება.', 'Sound becomes numbers too, by measuring air vibrations thousands of times per second.']]),
        },
        lessons: ['binary-data-representation.html'],
      },
      {
        id: 'cpu', kind: 'cpu', color: '#f9cc21', pos: [0, 0.5, -0.62], radius: 0.9, onBoard: true,
        title: bi('პროცესორი (CPU — ტვინი)', 'Processor (CPU — The Brain)'),
        role: bi('წამში მილიარდობით ნაბიჯი · ბირთვები', 'Billions of Steps/Sec · Cores'),
        mentalModel: bi('პროცესორი საოცრად სწრაფი, მაგრამ მარტივი შემსრულებელია. წამში მილიარდჯერ იმეორებს: 1) მოიტანე შემდეგი ბრძანება RAM-იდან, 2) გაიგე რას ითხოვს, 3) შეასრულე (შეკრიბე ან შეადარე).', 'The CPU repeats three tiny steps billions of times per second: Fetch the next instruction from RAM, Decode it, and Execute it.'),
        aiEra: {
          tradeoffs: list([['თანამედროვე პროცესორს რამდენიმე „ბირთვი“ (Core) აქვს, რომ მუსიკა, ბრაუზერი და ჩატი ერთდროულად ამუშაოს.', 'Multiple CPU cores let your computer play music, browse, and chat simultaneously.']]),
          watchOut: list([['რაც მეტს ითვლის პროცესორი, მით მეტ დენს მოიხმარს და ცხელდება — ამიტომ აგრილებს სპილენძის მილები და ვენტილატორი.', 'Hard computation turns electricity into heat, carried away by copper heat pipes and fans.']]),
          checkAi: list([['დააკვირდი დაფაზე ყვითელ სვეტებს — თითო სვეტი პროცესორის ერთი ნაკადია!', 'Look at the glowing yellow columns on the board — each column is a CPU thread!']]),
        },
        lessons: ['computer-hardware-boot.html'],
      },
      {
        id: 'gpu', kind: 'gpu', color: '#9484f0', pos: [1.72, 0.45, -0.66], radius: 0.75, onBoard: true,
        title: bi('ვიდეობარათი (GPU — მხატვარი)', 'Graphics Card (GPU — The Painter)'),
        role: bi('პიქსელები · ვიდეო · 3D და AI გამოთვლები', 'Pixels · Video · 3D & AI Math'),
        mentalModel: bi('სრულ ეკრანზე 2 მილიონზე მეტი პიქსელია და წამში 60-ჯერ უნდა განახლდეს! პროცესორს ეს გაუჭირდებოდა, ვიდეობარათს კი ათასობით პატარა ბირთვი აქვს, რომ ყველა წერტილი ერთდროულად დახატოს (სწორედ ის ხატავს ახლა ამ 3D სამყაროს!).', 'Your screen has millions of pixels refreshing 60 times a second. The GPU uses thousands of parallel mini-cores to paint them all at once — including this 3D scene!'),
        aiEra: {
          tradeoffs: list([['სწორედ ამ პარალელური ძალის გამო იყენებენ GPU-ებს როგორც 3D თამაშებისთვის, ისე ხელოვნური ინტელექტის გასაწვრთნელად!', 'That exact parallel math power is why GPUs drive both 3D worlds and modern AI!']]),
          watchOut: list([['მაღალი გრაფიკის დროს ვენტილატორი ჩქარდება და ლეპტოპის ბატარეა უფრო სწრაფად ჯდება.', 'Heavy 3D graphics spin up the fan and draw more battery power.']]),
          checkAi: list([['ზედა ზოლში „ჩილ რეჟიმი“ (C) ამშვიდებს GPU-ს, როცა ბატარეის დაზოგვა გინდა.', 'Chill Mode (C) lowers GPU work whenever you want quieter fans and longer battery life.']]),
        },
        lessons: ['computer-hardware-boot.html'],
      },
      {
        id: 'bios', kind: 'bios', color: '#df8c6f', pos: [1.95, 0.42, 1.28], radius: 0.68, onBoard: true,
        title: bi('ჩართვის ღილაკი და BIOS / UEFI', 'Power Button & BIOS / UEFI'),
        role: bi('როგორ იღვიძებს გამორთული კომპიუტერი', 'How a Cold Computer Wakes Up'),
        mentalModel: bi('გამორთულ კომპიუტერში RAM ცარიელია. დენის ღილაკზე დაჭერისას პატარა ჩიპში ჩაწერილი BIOS ამოწმებს, მუშაობს თუ არა ნაწილები, შემდეგ კი დისკიდან აღვიძებს ოპერაციულ სისტემას.', 'When off, RAM is empty. Pressing Power wakes a tiny built-in BIOS/UEFI chip that checks all parts and loads the Operating System from the SSD.'),
        aiEra: {
          tradeoffs: list([['პატარა მრგვალი ელემენტი დაფაზე ინახავს საათს მაშინაც კი, როცა კომპიუტერი გამორთულია.', 'A coin cell battery on the board keeps the clock ticking even when unplugged.']]),
          watchOut: list([['თუ ჩართვისას ეკრანი შავია და სიგნალი ისმის — BIOS გეუბნება, რომელი ნაწილია დაზიანებული.', 'Beeps or lights before the logo mean BIOS found a hardware fault during self-test.']]),
          checkAi: list([['ქვემოთ ჩართე „RAM დაზიანებულია“ ექსპერიმენტი და ნახე რა ხდება ჩართვისას!', 'Try the "RAM Fault" What-If toggle below to watch BIOS halt startup safely!']]),
        },
        lessons: ['computer-hardware-boot.html'],
      },
      {
        id: 'io', kind: 'form', color: '#2ed3bd', pos: [5.2, 1.6, 1.6], radius: 0.74,
        title: bi('შეყვანა და გამოტანა (Input / Output)', 'Input & Output Devices'),
        role: bi('კლავიატურა · მაუსი · მიკროფონი · ეკრანი · დინამიკი', 'Keyboard · Mouse · Mic · Screen · Speakers'),
        mentalModel: bi('ადამიანისა და კომპიუტერის სასაუბრო ხიდი: კლავიატურა, მაუსი, კამერა და მიკროფონი აწვდიან სიგნალს შიგნით (Input); ეკრანი და დინამიკები კი გიბრუნებენ შედეგს გარეთ (Output).', 'Your bridge to the machine: keyboards, mice, touchpads, and mics send signals IN (Input); screens and speakers send results OUT (Output).'),
        aiEra: {
          tradeoffs: list([['სენსორული ეკრანი ერთდროულად ორივეა — ხედავ სურათს (Output) და ეხები თითით (Input)!', 'A phone touchscreen is both at once — displaying Output while sensing finger Input!']]),
          watchOut: list([['უსადენო Bluetooth მოწყობილობებს მცირე დაყოვნება აქვს კაბელთან შედარებით.', 'Bluetooth peripherals add a few milliseconds of radio delay compared to wired USB.']]),
          checkAi: list([['ყოველი კლავიშის დაჭერა დედაპლატის სპილენძის ბილიკით მიდის პროცესორამდე.', 'Every keystroke travels as a tiny pulse along motherboard traces to the CPU.']]),
        },
        lessons: ['computer-hardware-boot.html'],
      },
    ],
    links: [
      ['io', 'electricity', 'input'], ['electricity', 'encoding', 'read'], ['electricity', 'cpu', 'cpu'],
      ['encoding', 'cpu', 'ram'], ['bios', 'cpu', 'up'], ['cpu', 'gpu', 'gpu'], ['gpu', 'io', 'down'],
    ],
  },

  // =========================================================================
  // LEVEL 1 — 2. MEMORY, STORAGE & FILES
  // =========================================================================
  memory: {
    id: 'memory',
    parent: 'macro',
    layout: 'hub',
    title: bi('მეხსიერება, დისკი და ფაილები', 'Memory, Disk & Files'),
    subtitle: bi('რატომ გვჭირდება RAM-იც და SSD-ც, და როგორ ცხოვრობენ ფაილები და საქაღალდეები', 'Why Computers Need Both RAM and SSD, and How Files & Folders Live'),
    summary: bi(
      'წარმოიდგინე სამზარეულო: RAM არის დახლი, სადაც ახლა ამზადებ კერძს; SSD კი საკუჭნაო, სადაც პროდუქტები ინახება.',
      'Think of a workshop: RAM is the desk in front of you right now; SSD is the storage closet holding everything long-term.',
    ),
    camera: { pos: [0, 7.5, 18.4], at: [0, 1.4, 0] },
    ring: { rx: 4.8, rz: 3.3, y: 0.55 },
    metrics: [
      { id: 'ram', label: bi('RAM დაკავებულია', 'RAM Desk Used'), unit: '%', color: 'ram', base: 42, max: 100, warn: 88 },
      { id: 'ssd', label: bi('SSD თავისუფალი ადგილი', 'SSD Free Space'), unit: 'GB', color: 'read', base: 240, max: 512, warnBelow: 35 },
      { id: 'speed', label: bi('წაკითხვის სისწრაფე', 'Access Speed'), unit: 'MB/s', color: 'cpu', base: 3400, max: 25000, warnBelow: 200 },
      { id: 'safe', label: bi('ფაილების დაცულობა', 'Backup Safety'), unit: '%', color: 'gpu', base: 100, max: 100, warnBelow: 60 },
    ],
    nodes: [
      {
        id: 'cpu-cache', kind: 'cpu', color: '#f9cc21', pos: [0, 1.8, -3.2], radius: 0.72,
        title: bi('პროცესორის ქეში (ჯიბე)', 'CPU Cache (Pocket)'),
        role: bi('ყველაზე სწრაფი · რამდენიმე მეგაბაიტი', 'Fastest · Just Megabytes'),
        mentalModel: bi('პროცესორის შიგნით ჩაშენებული პაწაწინა „ჯიბე“, სადაც ამ წამს საჭირო რიცხვები დევს — წვდომას წამის მემილიარდედი სჭირდება.', 'A tiny pocket right inside the CPU holding the exact numbers needed this nanosecond.'),
        aiEra: {
          tradeoffs: list([['უზომოდ სწრაფია, მაგრამ ძვირი და პატარა (სულ რამდენიმე MB).', 'Blazingly fast, yet physically tiny (only a few megabytes).']]),
          watchOut: list([['როცა მონაცემი ჯიბეში არ დევს, პროცესორი მიდის RAM-ის მაგიდასთან.', 'When data is not in cache, the CPU fetches it from the RAM desk.']]),
          checkAi: list([['სისწრაფის კიბე: CPU ქეში → RAM მაგიდა → SSD საწყობი → ინტერნეტი.', 'The speed ladder: CPU Cache → RAM Desk → SSD Storage → Internet.']]),
        },
        lessons: ['computer-hardware-boot.html'],
      },
      {
        id: 'ram-desk', kind: 'ram', color: '#dbe6f7', pos: [-3.8, 1.6, 0.8], radius: 0.86,
        title: bi('ოპერატიული მეხსიერება (RAM)', 'RAM (The Work Desk)'),
        role: bi('8–32 GB · სწრაფი · გამორთვისას სუფთავდება', '8–32 GB · Fast · Cleared on Power-Off'),
        mentalModel: bi('როცა ფოტოს ან Word-ის დოკუმენტს ხსნი, კომპიუტერს მისი ასლი SSD საწყობიდან გადმოაქვს RAM-ის სამუშაო მაგიდაზე. სანამ „შენახვას“ (Save) არ დააჭერ, ცვლილება მხოლოდ RAM-შია!', 'Opening an app or document copies it onto the fast RAM desk. Unsaved edits live ONLY in RAM until saved back to SSD!'),
        aiEra: {
          tradeoffs: list([['მეტი RAM ნიშნავს, რომ ბევრი პროგრამა ერთდროულად იმუშავებს შენელების გარეშე.', 'More RAM lets many heavy programs stay open smoothly at once.']]),
          watchOut: list([['დენი თუ უცებ ჩაქრა, RAM-ში შეუნახავი ტექსტი იკარგება (ამიტომ გვშველის Auto-Save).', 'Sudden power loss wipes RAM — which is why Auto-Save writes periodically to SSD.']]),
          checkAi: list([['თუ კომპიუტერი შენელდა, დახურე ზედმეტი პროგრამები და ტაბები, რომ მაგიდა გათავისუფლდეს.', 'Closing unused apps frees desk space immediately.']]),
        },
        lessons: ['computer-hardware-boot.html', 'how-code-runs.html'],
      },
      {
        id: 'ssd-warehouse', kind: 'ssd', color: '#58eec6', pos: [0, 1.6, 0.6], radius: 0.90,
        title: bi('დისკი (SSD — მუდმივი საწყობი)', 'SSD Drive (The Warehouse)'),
        role: bi('256 GB – 2 TB · ინახავს გამორთულზეც', '256 GB – 2 TB · Keeps Data Without Power'),
        mentalModel: bi('აქ ცხოვრობს ყველაფერი: ოპერაციული სისტემა, დაყენებული პროგრამები, ფოტოები და ვიდეოები. ძველი მბრუნავი დისკებისგან (HDD) განსხვავებით, თანამედროვე SSD-ს მოძრავი ნაწილები არ აქვს და უხმაუროდ მუშაობს.', 'Your permanent warehouse holding the OS, apps, and personal files even with power off — solid-state flash with zero moving parts.'),
        aiEra: {
          tradeoffs: list([['SSD-ზე 10-15% თავისუფალი ადგილის დატოვება აუცილებელია, რომ სწრაფად და დიდხანს იმუშაოს.', 'Leaving 10–15% free space on an SSD keeps it fast and healthy.']]),
          watchOut: list([['როცა ნაგვის ყუთიდან (Recycle Bin) შლი ფაილს, მისი ადგილი ახალი ჩანაწერებისთვის თავისუფლდება.', 'Emptying the Trash marks those blocks free to be overwritten.']]),
          checkAi: list([['შეამოწმე ხოლმე დისკის ადგილი — დიდი ვიდეოები და Downloads საქაღალდე ყველაზე სწრაფად ავსებს მას.', 'Large videos and forgotten Downloads fill drives fastest.']]),
        },
        lessons: ['computer-hardware-boot.html'],
      },
      {
        id: 'files-tree', kind: 'tree', color: '#4aa3ff', pos: [3.8, 1.6, 0.8], radius: 0.80,
        title: bi('ფაილები და საქაღალდეების ხე', 'Files, Folders & Extensions'),
        role: bi('.jpg · .pdf · .mp4 · .exe · გზა (Path)', '.jpg · .pdf · .mp4 · .exe · File Paths'),
        mentalModel: bi('დისკზე ყველა ფაილი უბრალოდ ბაიტების გრძელი სიაა. საქაღალდეები (Folders) მათ ხესავით ალაგებს, ხოლო ბოლოსართი (.jpg, .mp3, .pdf) ეუბნება სისტემას, რომელი პროგრამით გახსნას ის.', 'Every file is a sequence of bytes organized in a tree of folders. Extensions (.jpg, .pdf, .mp4) tell the OS how to interpret them.'),
        aiEra: {
          tradeoffs: list([['მოწესრიგებული საქაღალდეები და გასაგები სახელები საათობით ძებნას გიზოგავს.', 'Clean folder trees and descriptive names save hours of hunting.']]),
          watchOut: list([['საეჭვო ფაილი `photo.jpg.exe` სურათი არ არის — ბოლო `.exe` ნიშნავს გაშვებად პროგრამას (შესაძლო ვირუსს!).', 'A file named `photo.jpg.exe` is NOT a picture — the final `.exe` means an executable program!']]),
          checkAi: list([['ზოგი სისტემური ფაილი დამალულია (იწყება წერტილით, მაგ. `.env`), რომ შემთხვევით არ წაშალო.', 'Dotfiles (like `.git` or `.env`) are hidden by default to prevent accidental edits.']]),
        },
        lessons: ['operating-systems-processes.html', 'web-fundamentals.html'],
      },
      {
        id: 'cloud-drive', kind: 'cdn', color: '#c58bff', pos: [0, 1.4, 4.3], radius: 0.74,
        title: bi('ღრუბლოვანი შენახვა და Backup', 'Cloud Drive & Backups'),
        role: bi('Google Drive · iCloud · OneDrive · ფლეშკა', 'Google Drive · iCloud · OneDrive · USB'),
        mentalModel: bi('კომპიუტერი შეიძლება გაფუჭდეს ან დაიკარგოს. სინქრონიზაცია (Cloud Sync) შენი ფაილების ასლს ავტომატურად ინახავს დაცულ სერვერზე, რომ ტელეფონიდან ან ახალი კომპიუტერიდანაც გახსნა.', 'Hardware can fail or get lost. Cloud sync mirrors important folders to remote data centers so your work survives hardware accidents.'),
        aiEra: {
          tradeoffs: list([['3-2-1 ოქროს წესი: მნიშვნელოვანი ფაილის 3 ასლი — კომპიუტერში, გარე დისკზე და ღრუბელში.', 'The 3-2-1 rule: keep vital files on your PC, an external drive, and cloud backup.']]),
          watchOut: list([['სინქრონიზებულ საქაღალდეში ფაილის წაშლა ხშირად ყველა მოწყობილობიდან შლის მას (შეამოწმე Cloud Trash).', 'Deleting a synced file deletes it everywhere (check Cloud Trash within 30 days).']]),
          checkAi: list([['ჩართე ავტომატური სინქრონიზაცია სასწავლო და სამუშაო დოკუმენტებზე.', 'Turn on automatic backup for study and work folders.']]),
        },
        lessons: ['operating-systems-processes.html'],
      },
    ],
    links: [
      ['ssd-warehouse', 'ram-desk', 'read'], ['ram-desk', 'cpu-cache', 'ram'],
      ['ram-desk', 'ssd-warehouse', 'write'], ['ssd-warehouse', 'files-tree', 'read'],
      ['files-tree', 'cloud-drive', 'up'],
    ],
  },

  // =========================================================================
  // LEVEL 1 — 3. OPERATING SYSTEM (CONDUCTOR)
  // =========================================================================
  os: {
    id: 'os',
    parent: 'macro',
    layout: 'orbital',
    title: bi('ოპერაციული სისტემა — კომპიუტერის დირიჟორი', 'Operating System — The Conductor'),
    subtitle: bi('როგორ ინაწილებს ათობით პროგრამა ერთ პროცესორს, ეკრანსა და მეხსიერებას ჩხუბის გარეშე', 'How Dozens of Programs Share One Computer Peacefully'),
    summary: bi(
      'წარმოიდგინე, ყველა აპლიკაციას პირდაპირ რომ შეეძლოს რკინისა და სხვისი მეხსიერების ხელის ხლება — ერთი შეცდომა მთელ კომპიუტერს წაშლიდა! OS ბირთვი წესრიგის მცველია.',
      'If every app touched raw RAM and disk directly, one bug would wipe everything. The OS Kernel keeps strict order and safety.',
    ),
    camera: { pos: [0, 7.6, 18.8], at: [0, 1.5, 0] },
    ring: { rx: 4.8, rz: 3.4, y: 0.55 },
    metrics: [
      { id: 'procs', label: bi('გახსნილი პროცესები', 'Running Processes'), unit: '', color: 'read', base: 64, max: 300, warn: 220 },
      { id: 'cpu', label: bi('პროცესორის განაწილება', 'CPU Slice'), unit: '%', color: 'cpu', base: 20, max: 100, warn: 90 },
      { id: 'iso', label: bi('პროცესების იზოლაცია', 'Isolation Shield'), unit: '%', color: 'gpu', base: 100, max: 100, warnBelow: 80 },
      { id: 'resp', label: bi('სისტემის რეაქცია', 'UI Response'), unit: 'მწმ', color: 'down', base: 12, max: 500, warn: 150 },
    ],
    nodes: [
      {
        id: 'kernel', kind: 'kernel', color: '#3fdc7f', pos: [0, 1.7, 0], radius: 0.92,
        title: bi('სისტემის ბირთვი (Kernel)', 'The OS Kernel'),
        role: bi('მთავარი მსაჯული · System Calls', 'Central Referee · Hardware Gatekeeper'),
        mentalModel: bi('პროგრამას არ შეუძლია თვითონ აანთოს კამერა ან ჩაწეროს ფაილი — მან თავაზიანად უნდა სთხოვოს Kernel-ს. ბირთვი ამოწმებს ნებართვას და უსაფრთხოდ ასრულებს მოქმედებას.', 'No app touches cameras, files, or Wi-Fi directly — it asks the Kernel, which checks permissions and performs the work safely.'),
        aiEra: {
          tradeoffs: list([['როცა ტელეფონი გეკითხება „მივცე აპს მიკროფონის უფლება?“ — სწორედ OS გიცავს!', 'Permission popups ("Allow microphone?") are the OS protecting you!']]),
          watchOut: list([['ადმინისტრატორის უფლების (Run as Admin) მიცემა უცნობ პროგრამაზე მთელ დაცვას ხსნის.', 'Granting Administrator rights to unknown downloads hands over the master keys.']]),
          checkAi: list([['ბირთვი წამში ათასჯერ ანაცვლებს პროგრამებს პროცესორზე ისე სწრაფად, რომ გგონია ყველაფერი ერთდროულად მუშაობს.', 'The Kernel switches tasks thousands of times per second to create seamless multitasking.']]),
        },
        lessons: ['operating-systems-processes.html'],
      },
      {
        id: 'processes', kind: 'stack', color: '#f9cc21', pos: [-4.4, 1.6, 1.4], radius: 0.80,
        title: bi('პროცესები და იზოლაცია (Task Manager)', 'Processes & Isolation'),
        role: bi('თითო პროგრამა თავის დაცულ ყუთში', 'Each App in Its Own Protected Box'),
        mentalModel: bi('ყოველი გაშვებული პროგრამა იღებს საკუთარ ნომერს (PID) და იზოლირებულ მეხსიერებას. Chrome-ში თითო ტაბიც კი ცალკე პროცესია — ერთი ტაბი თუ გაიჭედა, დანარჩენი აგრძელებს მუშაობას!', 'Every running app gets an isolated memory box (Process). Even each browser tab is its own process so one crash never takes down the others.'),
        aiEra: {
          tradeoffs: list([['Task Manager / Activity Monitor გაჩვენებს, რომელი პროგრამა ხარჯავს ყველაზე მეტ CPU-ს და RAM-ს.', 'Task Manager / Activity Monitor lets you see and close misbehaving apps instantly.']]),
          watchOut: list([['ფონურად ავტომატურად ჩართული ათობით პროგრამა ანელებს კომპიუტერის ჩართვას.', 'Too many autostart apps slow down boot and drain battery in the background.']]),
          checkAi: list([['ქვემოთ ჩართე „ერთი პროგრამა გაიჭედა“ და ნახე როგორ იცავს იზოლაცია დანარჩენ სისტემას!', 'Toggle "App Frozen" below to see Process Isolation protect the rest of the system!']]),
        },
        lessons: ['operating-systems-processes.html'],
      },
      {
        id: 'drivers', kind: 'router', color: '#42acd2', pos: [-2.8, 2.3, -3.0], radius: 0.72,
        title: bi('დრაივერები (მოწყობილობების ენა)', 'Device Drivers'),
        role: bi('პრინტერი · ვიდეობარათი · ხმა · Wi-Fi', 'Printer · Graphics · Audio · Wi-Fi'),
        mentalModel: bi('მსოფლიოში ათასობით სხვადასხვა კამერა, პრინტერი და ვიდეობარათია. დრაივერი არის პატარა „თარჯიმანი“, რომელიც ოპერაციულ სისტემას კონკრეტულ მოწყობილობასთან საუბარს ასწავლის.', 'Drivers are small translators teaching the Operating System how to speak to a specific graphics card, printer, or Wi-Fi chip.'),
        aiEra: {
          tradeoffs: list([['მოწყობილობების უმეტესობას თანამედროვე OS თვითონვე ცნობს შეერთებისთანავე (Plug & Play).', 'Modern OSes include built-in drivers so most USB gear works the instant you plug it in.']]),
          watchOut: list([['საეჭვო საიტებიდან „დრაივერების განმაახლებელი“ პროგრამების გადმოწერა ვირუსების ხშირი წყაროა!', 'Avoid third-party "driver booster" downloads — use official OS or manufacturer updates only.']]),
          checkAi: list([['თუ ხმა ან მეორე ეკრანი უცებ არ მუშაობს, ხშირად დრაივერის განახლება ან გადატვირთვა შველის.', 'Display or audio glitches after updates are usually resolved by a clean driver update.']]),
        },
        lessons: ['operating-systems-processes.html'],
      },
      {
        id: 'gui-cli', kind: 'box', color: '#c58bff', pos: [4.4, 1.6, 1.4], radius: 0.78,
        title: bi('ფანჯრები (GUI) vs ტერმინალი (CLI)', 'Windows (GUI) vs Terminal (CLI)'),
        role: bi('ორი კარი ერთსა და იმავე ოთახში', 'Two Doors into the Exact Same Room'),
        mentalModel: bi('ფილმებში შავი ეკრანი წარწერებით (ტერმინალი) „ჰაკერულ ჯადოქრობად“ ჩანს. სინამდვილეში ის ზუსტად იმავე საქაღალდეებსა და პროგრამებს მართავს, რასაც მაუსით ხედავ — უბრალოდ ტექსტური ბრძანებებით და ბევრად უფრო სწრაფად ავტომატიზაციისთვის!', 'Movies make the dark Terminal look like hacker magic. In reality, it views and controls the exact same folders as File Explorer — just with fast text commands!'),
        aiEra: {
          tradeoffs: list([['მაუსი და ფანჯრები (GUI) ინტუიციურია დასაწყებად; ტერმინალი (CLI) კი 1 ბრძანებით 1000 ფაილს ამუშავებს.', 'Graphical windows are intuitive to explore; the CLI automates repetitive tasks in one line.']]),
          watchOut: list([['ტერმინალში წაშლის ბრძანება ნაგვის ყუთში არ აგდებს ფაილს — პირდაპირ შლის!', 'CLI delete commands bypass the Recycle Bin — double-check before hitting Enter!']]),
          checkAi: list([['`pwd` (სად ვარ), `ls` (რა დევს აქ), `cd` (შესვლა) — სულ ეს სამი ბრძანებაა საწყისი გასაღები.', '`pwd` (where am I), `ls` (list files), and `cd` (open folder) unlock the terminal.']]),
        },
        lessons: ['operating-systems-processes.html', 'terminal-npm-vite.html'],
      },
      {
        id: 'os-family', kind: 'compass', color: '#2ed3bd', pos: [2.8, 2.3, -3.0], radius: 0.74,
        title: bi('Windows, macOS, Linux, Android, iOS', 'Major Operating Systems'),
        role: bi('სამუშაო კომპიუტერები · ტელეფონები · სერვერები', 'Desktops · Phones · Cloud Servers'),
        mentalModel: bi('კომპიუტერებზე გვხვდება Windows, macOS და Linux; ტელეფონებზე — Android და iOS. ხოლო ინტერნეტის სერვერების 90%-ზე მეტი მუშაობს Linux-ზე, რადგან უფასო, მსუბუქი და საოცრად სტაბილურია.', ' laptops run Windows or macOS, phones run Android or iOS, and over 90% of the world’s internet servers run Linux.'),
        aiEra: {
          tradeoffs: list([['გარეგნულად განსხვავდებიან, მაგრამ ყველას შიგნით ერთი და იგივე პრინციპია: Kernel, პროცესები და ფაილები.', 'Different coats of paint, same core architecture underneath: Kernel, processes, and files.']]),
          watchOut: list([['Windows-ის `.exe` პროგრამა Mac-ზე ან ტელეფონზე პირდაპირ არ ირთვება — თითო სისტემას თავისი ფორმატი აქვს (ვებ-საიტები კი ყველგან მუშაობს!).', 'Native `.exe` apps target one OS, whereas web apps inside a browser work everywhere!']]),
          checkAi: list([['სწორედ ამიტომ გახდა ბრაუზერი და ვები ყველაზე უნივერსალური პლატფორმა მსოფლიოში.', 'That cross-platform universality is why the Web became humanity’s shared platform.']]),
        },
        lessons: ['operating-systems-processes.html'],
      },
    ],
    links: [
      ['processes', 'kernel', 'cpu'], ['kernel', 'drivers', 'down'],
      ['gui-cli', 'kernel', 'input'], ['os-family', 'kernel', 'read'],
    ],
  },

  // =========================================================================
  // LEVEL 1 — 4. ROUTER, WI-FI & INTERNET PATH
  // =========================================================================
  internet: {
    id: 'internet',
    parent: 'macro',
    layout: 'network',
    title: bi('როუტერი, Wi-Fi და გზა ინტერნეტში', 'Router, Wi-Fi & the Internet Highway'),
    subtitle: bi('როგორ მოგზაურობს შენი მესიჯი ოთახიდან ზღვის ფსკერის კაბელებით მეორე კონტინენტამდე', 'How Your Message Travels from Your Room Across Undersea Fiber'),
    summary: bi(
      'ინტერნეტი „ჰაერში“ მხოლოდ შენს ოთახშია (Wi-Fi-მდე) — იქიდან მონაცემთა 99% მიწისქვეშა და ოკეანის ფსკერზე გაყვანილ მინის ბოჭკოვან კაბელებში სინათლის სხივებად მიქრის!',
      'The internet is wireless only across your room! Beyond your router, 99% of global traffic races as laser pulses inside glass fiber under streets and oceans.',
    ),
    camera: { pos: [0, 8.4, 23.8], at: [0, 2.1, -3.0] },
    ring: { rx: 4.8, rz: 3.4, y: 0.6 },
    metrics: [
      { id: 'ping', label: bi('გზის დრო (Ping)', 'Travel Time (Ping)'), unit: 'მწმ', color: 'down', base: 42, max: 700, warn: 200 },
      { id: 'signal', label: bi('კავშირის ხარისხი', 'Link Quality'), unit: '%', color: 'read', base: 96, max: 100, warnBelow: 55 },
      { id: 'hops', label: bi('გავლილი სადგურები', 'Stations Passed'), unit: '', color: 'up', base: 6, max: 14, warn: 11 },
      { id: 'km', label: bi('მანძილი კაბელში', 'Cable Distance'), unit: 'კმ', color: 'gpu', base: 2800, max: 12000, warn: 9500 },
    ],
    nodes: [
      {
        id: 'wifi-cable', kind: 'live', color: '#4aa3ff', pos: [-5.4, 1.4, 3.2], radius: 0.74,
        title: bi('Wi-Fi ტალღები და კაბელი', 'Wi-Fi Waves vs Ethernet Cable'),
        role: bi('რადიოტალღა ჰაერში vs სინათლე სადენში', 'Radio in Air vs Direct Wire'),
        mentalModel: bi('Wi-Fi რადიოტალღებით გადასცემს 0-ებს და 1-ებს როუტერამდე — კომფორტულია, მაგრამ ბეტონის კედლები და მეზობლის როუტერები ასუსტებს. Ethernet კაბელი პირდაპირი ხაზია შეფერხების გარეშე.', 'Wi-Fi sends 0s and 1s over radio waves; walls and interference weaken it. An Ethernet cable provides a direct interference-free lane.'),
        aiEra: {
          tradeoffs: list([['ვიდეოზარის ან მნიშვნელოვანი ლექციის დროს კაბელი ან როუტერთან ახლოს ყოფნა წყვეტებს აქრობს.', 'For important calls or lectures, a cable or clear line-of-sight prevents dropouts.']]),
          watchOut: list([['უპაროლო საჯარო Wi-Fi-ში (კაფე/აეროპორტი) სხვებსაც შეუძლიათ დაუშიფრავი ტრაფიკის დანახვა.', 'Open public Wi-Fi is shared — rely only on HTTPS sites or a trusted VPN.']]),
          checkAi: list([['ქვემოთ სცადე „სუსტი Wi-Fi“ vs „კაბელი“!', 'Test the "Weak Wi-Fi" experiment below!']]),
        },
        lessons: ['web-fundamentals.html'],
      },
      {
        id: 'home-router', kind: 'router', color: '#7ea6ff', pos: [-2.0, 1.4, 4.4], radius: 0.76,
        title: bi('სახლის როუტერი', 'Home Router'),
        role: bi('შიდა ქსელი · აერთიანებს ტელეფონსა და ლეპტოპს', 'Home Gate · Connects All Your Devices'),
        mentalModel: bi('როუტერი ქმნის შენს პატარა საოჯახო ქსელს და ყველა მოწყობილობას (ტელეფონს, ტელევიზორს, ლეპტოპს) ერთ გარე მისამართზე აერთიანებს პროვაიდერისკენ.', 'Your router runs a private home network so phones, TVs, and laptops share one internet line safely.'),
        aiEra: {
          tradeoffs: list([['როუტერის ბინის შუაში (და არა კარადაში!) დადგმა საგრძნობლად აუმჯობესებს დაჭერას.', 'Placing the router centrally out in the open dramatically improves coverage.']]),
          watchOut: list([['ქარხნული პაროლის (`admin/admin`) შეუცვლელად დატოვება როუტერზე.', 'Leaving default factory admin passwords on a home router.']]),
          checkAi: list([['როუტერის გადატვირთვა ხშირად ასუფთავებს მის გადავსებულ დროებით მეხსიერებას.', 'Restarting a sluggish router clears its tiny internal RAM table.']]),
        },
        lessons: ['web-fundamentals.html'],
      },
      {
        id: 'packets', kind: 'queue', color: '#f9cc21', pos: [2.0, 1.4, 4.4], radius: 0.76,
        title: bi('პაკეტები (ციფრული კონვერტები)', 'Packets (Digital Envelopes)'),
        role: bi('დაჭრა · გაგზავნა · თავიდან აწყობა', 'Slice · Route · Reassemble'),
        mentalModel: bi('დიდი ფოტო ან ვიდეო მთლიანად ვერ გაძვრება ქსელში. კომპიუტერი მას ათასობით პატარა დანომრილ კონვერტად („პაკეტად“) ჭრის; თითოეულს აწერია გამგზავნისა და მიმღების IP მისამართი, მიმღები კი მათ ისევ სურათად აწყობს!', 'Large photos or videos cannot travel in one piece. They are sliced into thousands of numbered digital envelopes (packets) and reassembled on arrival!'),
        aiEra: {
          tradeoffs: list([['თუ გზაში ერთი პაკეტი დაიკარგა, მთელი ფოტოს თავიდან გაგზავნა არაა საჭირო — მხოლოდ ის ერთი პატარა პაკეტი იგზავნება ხელახლა!', 'If one packet drops along the way, TCP requests just that tiny missing piece instead of restarting!']]),
          watchOut: list([['ვიდეოზარისას ბევრი დაკარგული პაკეტი იწვევს ხმისა და კადრის „დაკუბიკებას“.', 'High packet loss causes robotic voice or frozen video frames on live calls.']]),
          checkAi: list([['დააკვირდი მფრინავ ნაწილაკებს სცენაზე — თითოეული სწორედ ერთი პაკეტია!', 'Every glowing particle flying along the pipes represents packets in motion!']]),
        },
        lessons: ['web-fundamentals.html'],
      },
      {
        id: 'dns-book', kind: 'dns', color: '#c58bff', pos: [5.4, 1.5, 2.8], radius: 0.74,
        title: bi('DNS — სატელეფონო წიგნი', 'DNS — The Phonebook'),
        role: bi('google.com → 142.250.185.78', 'Domain Name → IP Address'),
        mentalModel: bi('ადამიანებს გვიადვილდება სახელების დამახსოვრება (`youtube.com`), კომპიუტერები კი ერთმანეთს მხოლოდ ციფრული მისამართებით (`142.250.185.78` — IP) პოულობენ. DNS წამის მეასედში თარგმნის სახელს IP მისამართად.', 'Humans remember names (`youtube.com`), computers route by numerical IP addresses. DNS translates names to IPs in milliseconds.'),
        aiEra: {
          tradeoffs: list([['პირველი გახსნის შემდეგ ბრაუზერი იმახსოვრებს IP-ს, რომ მეორედ ძებნა აღარ დასჭირდეს.', 'Browsers cache DNS answers locally so repeat visits skip the lookup.']]),
          watchOut: list([['ერთი შეცვლილი ასო დომენში (`g00gle.com`) სულ სხვა, ყალბ მისამართზე მიგიყვანს!', 'A single lookalike letter in a domain name points to a completely different server!']]),
          checkAi: list([['ყოველთვის დახედე დომენის ზუსტ სახელს მისამართის ზოლში.', 'Always glance at the exact domain name before entering credentials.']]),
        },
        lessons: ['web-fundamentals.html'],
      },
      {
        id: 'isp-sea', kind: 'edge', color: '#2ed3bd', pos: [0, 2.3, -2.8], radius: 0.84,
        title: bi('პროვაიდერი და ზღვის ფსკერის კაბელები', 'ISP & Undersea Fiber Cables'),
        role: bi('თბილისი → შავი ზღვა → ფრანკფურტი → ამერიკა', 'Tbilisi → Black Sea → Frankfurt → USA'),
        mentalModel: bi('შენი პროვაიდერი უერთდება საერთაშორისო მაგისტრალებს. ოკეანეებისა და შავი ზღვის ფსკერზე ადამიანის მაჯის სისქის მინის ბოჭკოვანი კაბელები დევს, სადაც მონაცემი ლაზერის სინათლედ წამში 200,000 კმ სიჩქარით მიქრის!', 'Oceans are crossed by garden-hose-sized armored cables resting on the sea floor, carrying laser pulses at 200,000 km/sec!'),
        aiEra: {
          tradeoffs: list([['დედამიწაზე ასობით ასეთი კაბელია — თუ გემის ღუზამ ერთი გაწყვიტა, ტრაფიკი ავტომატურად სხვა კაბელით წავა!', 'Hundreds of cables form a mesh — if an anchor cuts one, traffic reroutes automatically!']]),
          watchOut: list([['შორეულ კონტინენტამდე სინათლესაც კი ~70–150 მილიწამი სჭირდება წასვლა-წამოსასვლელად.', 'Even laser light needs ~140ms to cross continents and return.']]),
          checkAi: list([['უკან დედამიწაზე ანათებს ზუსტი მარშრუტი: თბილისი → ფრანკფურტი → ვირჯინია!', 'Look at the glowing arcs on the Earth behind: Tbilisi → Frankfurt → Virginia!']]),
        },
        lessons: ['web-fundamentals.html'],
      },
    ],
    links: [
      ['wifi-cable', 'home-router', 'up'], ['home-router', 'packets', 'cpu'],
      ['home-router', 'dns-book', 'read'], ['packets', 'isp-sea', 'up'], ['isp-sea', 'home-router', 'down'],
    ],
  },

  // =========================================================================
  // LEVEL 1 — 5. SERVERS, CLOUD & DATABASES
  // =========================================================================
  cloud: {
    id: 'cloud',
    parent: 'macro',
    layout: 'network',
    title: bi('სერვერები, „ღრუბელი“ და მონაცემთა ბაზა', 'Servers, The Cloud & Databases'),
    subtitle: bi('რა დგას YouTube-ის, ბანკის აპის ან Instagram-ის მეორე მხარეს', 'What Actually Lives on the Other Side of Every App & Website'),
    summary: bi(
      'როცა ტელეფონში აპს ხსნი, ეკრანი შენს ხელშია, მაგრამ მონაცემები და მთავარი პროგრამა შორეულ მონაცემთა ცენტრში — სერვერებსა და ბაზებში ცხოვრობს.',
      'Your phone holds the screen, while the shared data and business rules live in 24/7 Data Centers across the globe.',
    ),
    camera: { pos: [0, 8.2, 22.8], at: [0, 2.0, -2.6] },
    ring: { rx: 4.9, rz: 3.4, y: 0.6 },
    metrics: [
      { id: 'users', label: bi('მომხმარებლები ხაზზე', 'Online Visitors'), unit: '/წმ', color: 'live', base: 1200, max: 10000, warn: 8500 },
      { id: 'ms', label: bi('სერვერის პასუხი', 'Server Reply'), unit: 'მწმ', color: 'down', base: 24, max: 800, warn: 250 },
      { id: 'db', label: bi('ბაზის ჩანაწერები', 'Database State'), unit: '%', color: 'read', base: 100, max: 100, warnBelow: 80 },
      { id: 'status', label: bi('მდგომარეობა (კოდი)', 'HTTP Status'), unit: '', color: 'gpu', base: 200, max: 599, warn: 400 },
    ],
    nodes: [
      {
        id: 'cdn-edge', kind: 'cdn', color: '#58eec6', pos: [-5.0, 1.5, 2.8], radius: 0.78,
        title: bi('ახლო ასლი (CDN)', 'Nearby Copy (CDN)'),
        role: bi('ვიდეოებისა და ფოტოების სწრაფი საწყობი', 'Fast Local Copies of Videos & Photos'),
        mentalModel: bi('მილიონმა ადამიანმა თბილისიდან ამერიკაში რომ არ იაროს ერთი და იმავე პოპულარული ვიდეოსთვის, კომპანიები მის ასლს ახლო ქალაქის სერვერზე (CDN) ინახავენ — ამიტომ ირთვება მყისიერად!', 'Instead of fetching popular videos across the ocean every time, CDNs store local copies in nearby cities for instant playback.'),
        aiEra: {
          tradeoffs: list([['ამცირებს ლოდინს 150 მწმ-დან 10 მწმ-მდე და განტვირთავს მთავარ სერვერს.', 'Cuts delay from 150ms to ~10ms while taking load off the main server.']]),
          watchOut: list([['საჯარო ფოტოები CDN-ზეა, მაგრამ პირადი საბანკო ბალანსი ყოველთვის დაცული ბაზიდან მოდის.', 'Public assets live on CDNs; private bank balances come straight from protected databases.']]),
          checkAi: list([['ქვემოთ ჩართე „CDN გამორთულია“ და ნახე რამდენად გრძელდება გზა!', 'Toggle CDN below to compare local vs trans-ocean delivery!']]),
        },
        lessons: ['web-fundamentals.html', 'deployment.html'],
      },
      {
        id: 'balancer', kind: 'gate', color: '#f9cc21', pos: [-1.8, 1.5, 4.2], radius: 0.76,
        title: bi('დატვირთვის გამანაწილებელი', 'Load Balancer'),
        role: bi('მოძრაობის მარეგულირებელი სერვერების წინ', 'Traffic Director in Front of Servers'),
        mentalModel: bi('დიდ საიტს ერთი კომპიუტერი ვერ ეყოფა. შესასვლელში დგას „გამანაწილებელი“ (სუპერმარკეტის სალაროების რიგის მომწესრიგებელივით), რომელიც ახალ მომხმარებელს ყველაზე თავისუფალ სერვერთან უშვებს.', 'Big services run hundreds of servers behind one address. The Load Balancer directs each visitor to a free, healthy server.'),
        aiEra: {
          tradeoffs: list([['თუ ერთი სერვერი გაფუჭდა, გამანაწილებელი წამში სხვაზე გადართავს — მომხმარებელი ვერაფერს იგრძნობს!', 'If one server crashes, traffic seamlessly shifts to healthy siblings with zero downtime.']]),
          watchOut: list([['როცა ბილეთების გაყიდვაზე უცებ მილიონი კაცი შედის, სწორედ აქ იქმნება ვირტუალური რიგი.', 'Sudden ticket-sale spikes test load balancers and auto-scaling limits.']]),
          checkAi: list([['ეს არის მიზეზი, რატომაც დიდი სერვისები თითქმის არასოდეს ითიშება.', 'Redundancy + load balancing keep modern cloud services running 24/7.']]),
        },
        lessons: ['how-code-runs.html'],
      },
      {
        id: 'web-server', kind: 'server', color: '#c58bff', pos: [1.8, 1.6, 4.2], radius: 0.82,
        title: bi('სერვერი და API (ოფიციანტი)', 'Server & API (The Waiter)'),
        role: bi('ამოწმებს უფლებას · ასრულებს წესებს', 'Checks Rules & Serves Requests'),
        mentalModel: bi('წარმოიდგინე რესტორანი: შენი ეკრანი მენიუა, ბაზა — სამზარეულო, API სერვერი კი ოფიციანტი. შენ სამზარეულოში ვერ შეხვალ; ოფიციანტს ეუბნები შეკვეთას, ის ამოწმებს ვინ ხარ და მოაქვს მხოლოდ ის, რისი უფლებაც გაქვს (კოდი 200 = ყველაფერი კარგადაა, 404 = ვერ მოიძებნა, 500 = სერვერს შეეშალა).', 'Think of a restaurant: your app is the menu, the database is the kitchen, and the API Server is the waiter checking permissions and returning status codes (200 OK, 404 Not Found, 500 Error).'),
        aiEra: {
          tradeoffs: list([['სერვერი არასოდეს ენდობა ბრმად კლიენტს — ფასს და ბალანსს ყოველთვის თვითონ ამოწმებს!', 'Servers never trust client numbers blindly — prices and permissions are verified server-side!']]),
          watchOut: list([['კოდი 500 ნიშნავს, რომ პრობლემა შენს კომპიუტერში არ არის — სერვერის მხარეს მოხდა შეფერხება.', 'A 500 error means the remote server stumbled — your own computer is fine.']]),
          checkAi: list([['API საშუალებას აძლევს სხვადასხვა პროგრამებს (მაგ. მაღაზიას და ბანკს) უსაფრთხოდ ისაუბრონ.', 'APIs let separate systems (like an online shop and a bank) coordinate securely.']]),
        },
        lessons: ['web-fundamentals.html', 'fetch-api.html'],
      },
      {
        id: 'database', kind: 'db', color: '#ff6f5e', pos: [5.0, 1.7, 2.4], radius: 0.82,
        title: bi('მონაცემთა ბაზა (Database)', 'Database (Organized Vault)'),
        role: bi('ანგარიშები · მესიჯები · შეკვეთები · ბექაფი', 'Accounts · Messages · Orders · Backups'),
        mentalModel: bi('უზარმაზარი, ელვისებური ციფრული კარტოთეკა. როცა პაროლით შედიხარ ან თანხას რიცხავ, ბაზა გარანტიას იძლევა, რომ თანხა ან სრულად გადავა, ან საერთოდ არ ჩამოიჭრება — შუა გზაში არაფერი დაიკარგება.', 'An ultra-fast structured vault guaranteeing that transfers and records are stored accurately, indexed for instant search, and backed up continuously.'),
        aiEra: {
          tradeoffs: list([['ინდექსების წყალობით ბაზა მილიარდ ჩანაწერში შენს პროფილს რამდენიმე მილიწამში პოულობს.', 'Indexes let databases find one user among a billion rows in milliseconds.']]),
          watchOut: list([['ბაზაზე პირდაპირი წვდომა გარედან დაკეტილია — მასთან მხოლოდ სერვერი საუბრობს.', 'Databases stay locked behind servers, never exposed directly to the public internet.']]),
          checkAi: list([['ყველა სერიოზული ბაზა ავტომატურ ასლებს (Replicas) ინახავს მონაცემის დაკარგვისგან დასაცავად.', 'Production databases replicate across multiple machines so hardware failure loses zero data.']]),
        },
        lessons: ['react-supabase-auth.html'],
      },
      {
        id: 'datacenter', kind: 'compass', color: '#2ed3bd', pos: [0, 2.4, -2.4], radius: 0.78,
        title: bi('მონაცემთა ცენტრი (რა არის Cloud?)', 'Data Center (Physical Cloud)'),
        role: bi('კარადები · გაგრილება · სარეზერვო დენი', 'Server Racks · Cooling · Backup Power'),
        mentalModel: bi('სტადიონისხელა დაცული შენობა, სადაც კარადებში აწყვია ათასობით სერვერი, მძლავრი კონდიციონერები და საკუთარი ელექტროგენერატორები, რომ ქალაქში დენის წასვლის დროსაც არც ერთი წამით არ გაითიშოს.', 'A stadium-sized building housing rows of server racks, industrial cooling, redundant fiber lines, and backup generators.'),
        aiEra: {
          tradeoffs: list([['კომპანიებს აღარ უწევთ საკუთარი სერვერების ყიდვა — წუთებში ქირაობენ სიმძლავრეს Cloud-ში (AWS, Google, Cloudflare).', 'Teams rent elastic capacity in seconds instead of buying physical server rooms.']]),
          watchOut: list([['მონაცემთა ცენტრები უზარმაზარ ენერგიასა და წყალს მოიხმარენ გაგრილებისთვის (განსაკუთრებით AI-ს ეპოქაში).', 'Data centers consume massive electricity and cooling — efficiency matters environmentally.']]),
          checkAi: list([['ასე იკვრება წრე: შენი ლეპტოპი ↔ როუტერი ↔ ზღვის კაბელი ↔ მონაცემთა ცენტრი!', 'This completes the physical loop: Your Laptop ↔ Router ↔ Undersea Fiber ↔ Data Center!']]),
        },
        lessons: ['how-code-runs.html', 'deployment.html'],
      },
    ],
    links: [
      ['cdn-edge', 'balancer', 'up'], ['balancer', 'web-server', 'cpu'],
      ['web-server', 'database', 'write'], ['database', 'web-server', 'read'],
      ['datacenter', 'web-server', 'live'], ['datacenter', 'database', 'ram'],
    ],
  },

  // =========================================================================
  // LEVEL 1 — 6. WEB BROWSER (WITH LEVEL-2 PORTALS INTO HTML / CSS / JS / APPS!)
  // =========================================================================
  browser: {
    id: 'browser',
    parent: 'macro',
    layout: 'pipeline',
    title: bi('ბრაუზერი შიგნიდან — როგორ ცოცხლდება საიტი', 'Inside the Browser — How a Website Comes Alive'),
    subtitle: bi('სამი ფუნდამენტური შრე (HTML + CSS + JavaScript) — ორჯერ დააკლიკე თითოეულს კიდევ უფრო ღრმად ჩასასვლელად!', 'Three Core Layers (HTML + CSS + JS) — Double-click any of them to dive to Level 2!'),
    summary: bi(
      'ნებისმიერი ვებ-გვერდი სახლივით შენდება: HTML არის კედლები და ტექსტი, CSS — შეღებვა და დიზაინი, JavaScript — ელექტროობა და მოძრაობა. თითოეულ კვანძში კიდევ ცალკე 3D სამყაროა!',
      'Every webpage is built like a house: HTML is the structure, CSS is the interior design, and JavaScript brings interactive life. Double-click any layer to enter its own 3D world!',
    ),
    camera: { pos: [0, 7.6, 18.8], at: [0, 1.4, 0] },
    ring: { rx: 4.9, rz: 3.3, y: 0.55 },
    metrics: [
      { id: 'load', label: bi('გვერდის აწყობა', 'Page Load'), unit: 'მწმ', color: 'down', base: 140, max: 1200, warn: 450 },
      { id: 'fps', label: bi('ანიმაციის სირბილე', 'Smoothness'), unit: 'fps', color: 'read', base: 60, max: 60, warnBelow: 40 },
      { id: 'tabs', label: bi('ტაბის მეხსიერება', 'Tab Memory'), unit: 'MB', color: 'ram', base: 95, max: 600, warn: 380 },
      { id: 'sec', label: bi('კავშირი', 'Connection'), unit: '', color: 'gpu', base: 1, max: 1, staticText: 'HTTPS ✓' },
    ],
    nodes: [
      {
        id: 'url-http', kind: 'globe', color: '#42acd2', pos: [-5.4, 1.5, 1.6], radius: 0.74,
        title: bi('მისამართი (URL) და მოთხოვნა', 'Web Address (URL) & HTTP'),
        role: bi('https:// · დომენი · გზა სერვერისკენ', 'https:// · Domain · Asking the Server'),
        mentalModel: bi('URL არის საფოსტო მისამართი: `https://` ითხოვს დაცულ არხს, `example.ge` ასახელებს შენობას (სერვერს), `/courses` კი კონკრეტულ ოთახს.', 'A URL is a postal address: `https://` demands an encrypted line, the domain names the building, and `/path` names the room.'),
        aiEra: {
          tradeoffs: list([['ბმულზე (Link) ერთი დაჭერით წამში მსოფლიოს ნებისმიერ სერვერზე გადადიხარ — ამიტომ ჰქვია „ობობას ქსელი“ (Web).', 'Hyperlinks weave documents across continents into one connected Web.']]),
          watchOut: list([['გრძელ ბმულში მთავარი ყოველთვის პირველი `/` ნიშნის წინ მდგომი ნამდვილი დომენია.', 'In long URLs, only the main domain right before the first `/` tells you who really owns the site.']]),
          checkAi: list([['F12 კლავიში ნებისმიერ ბრაუზერში ხსნის „რენტგენს“ (DevTools), სადაც ყველა მოთხოვნას საკუთარი თვალით ნახავ!', 'Pressing F12 in any browser opens DevTools — an X-ray showing every file and request live!']]),
        },
        lessons: ['web-fundamentals.html'],
      },
      {
        id: 'html-node', enterWorld: 'html', kind: 'tree', color: '#ff6f5e', pos: [-2.2, 1.6, 2.5], radius: 0.84,
        title: bi('HTML — ჩონჩხი და შინაარსი', 'HTML — Structure & Meaning'),
        role: bi('შედი შიგნით ↗ · სათაურები, ტექსტი, სურათები, ფორმები', 'Enter Inside ↗ · Headings, Text, Media, Forms'),
        mentalModel: bi('HTML ეუბნება ბრაუზერს რა დევს გვერდზე: „ეს მთავარი სათაურია, ეს აბზაცია, ეს სურათია, ეს კი შესავსები ფორმა“. CSS-ის გარეშეც კი HTML გვერდი სრულად იკითხება!', 'HTML defines WHAT is on the page: headings, paragraphs, images, buttons, and forms. Double-click to enter the 3D HTML & DOM world!'),
        aiEra: {
          tradeoffs: list([['სწორი HTML ეხმარება უსინათლო ადამიანების ხმოვან წამკითხველსაც და Google-ის ძებნასაც.', 'Meaningful HTML tags make sites accessible to screen readers and understandable to search engines.']]),
          watchOut: list([['არასწორად აწყობილ გვერდზე კლავიატურით გადაადგილება შეუძლებელი ხდება.', 'Sloppy markup breaks keyboard navigation and accessibility.']]),
          checkAi: list([['ორჯერ დააკლიკე, რომ ჩახვიდე HTML-ისა და DOM ხის შიდა 3D სამყაროში!', 'Double-click to fly down into the Level-2 HTML & DOM 3D World!']]),
        },
        lessons: ['html-basics.html', 'semantic-html.html', 'html-forms.html'],
      },
      {
        id: 'css-node', enterWorld: 'css', kind: 'layers', color: '#4aa3ff', pos: [0, 2.2, -2.4], radius: 0.84,
        title: bi('CSS — დიზაინი და განლაგება', 'CSS — Style, Layout & Motion'),
        role: bi('შედი შიგნით ↗ · ფერები, შრიფტები, მობილურზე მორგება', 'Enter Inside ↗ · Colors, Layout, Responsive'),
        mentalModel: bi('თუ HTML შენობის კედლებია, CSS არის არქიტექტურული დიზაინი: ფერები, ზომები, სვეტებად დალაგება და ის, რომ ერთი და იგივე საიტი დიდ მონიტორზეც ლამაზი იყოს და ტელეფონის პატარა ეკრანზეც.', 'If HTML is the walls, CSS is the design and layout — adapting the exact same page gracefully from huge monitors to phone screens.'),
        aiEra: {
          tradeoffs: list([['ერთი CSS ფაილის შეცვლით შეგიძლია მთელი საიტი ღამის (Dark) რეჟიმზე გადართო.', 'Changing a few CSS color tokens switches an entire site from Light to Dark theme instantly.']]),
          watchOut: list([['ცუდად დაწერილი ანიმაცია ტვირთავს პროცესორს და კადრებს აფერხებს.', 'Heavy layout animations cause visual stutter on phones.']]),
          checkAi: list([['ორჯერ დააკლიკე, რომ ჩახვიდე CSS-ის და ეკრანზე ხატვის შიდა 3D სამყაროში!', 'Double-click to fly down into the Level-2 CSS & Render Pipeline 3D World!']]),
        },
        lessons: ['css-basics.html', 'flexbox.html', 'responsive-design.html'],
      },
      {
        id: 'js-node', enterWorld: 'js', kind: 'loop', color: '#f9cc21', pos: [2.2, 1.6, 2.5], radius: 0.86,
        title: bi('JavaScript — ტვინი და ინტერაქცია', 'JavaScript — Logic & Interactivity'),
        role: bi('შედი შიგნით ↗ · კლიკებზე რეაქცია, გამოთვლა, ცოცხალი განახლება', 'Enter Inside ↗ · Events, Logic & Live Data'),
        mentalModel: bi('HTML და CSS უძრავი ნახატივითაა. JavaScript არის პროგრამირების ენა ბრაუზერში, რომელიც რეაგირებს შენს კლიკზე, ამოწმებს შევსებულ ფორმას, მოაქვს ახალი მესიჯები გვერდის გადატვირთვის გარეშე და აცოცხლებს თამაშებსა და რუკებს.', 'JavaScript is the programming engine inside the browser: responding to clicks, updating live feeds without reloading, and running web apps.'),
        aiEra: {
          tradeoffs: list([['ბრაუზერი JS-ს უსაფრთხო „ქვიშის ყუთში“ (Sandbox) ამუშავებს — საიტს არ შეუძლია შენს დისკზე ფაილების დაუკითხავად წაკითხვა!', 'Browsers lock website JavaScript in a strict Sandbox — a random webpage cannot silently read your personal files!']]),
          watchOut: list([['თუ საიტის JS უსასრულო გამოთვლაში გაიჭედა, სწორედ ის ტაბი შეშდება.', 'A runaway JS script freezes its own tab while leaving your other tabs safe.']]),
          checkAi: list([['ორჯერ დააკლიკე, რომ ჩახვიდე JavaScript-ისა და Event Loop-ის შიდა 3D სამყაროში!', 'Double-click to fly down into the Level-2 JavaScript & Event Loop 3D World!']]),
        },
        lessons: ['javascript-basics.html', 'dom-manipulation.html', 'async-javascript.html'],
      },
      {
        id: 'webapp-node', enterWorld: 'webapp', kind: 'atom', color: '#c58bff', pos: [5.4, 1.6, 1.4], radius: 0.82,
        title: bi('თანამედროვე ვებ-აპები (React & TS)', 'Modern Web Apps (React & TS)'),
        role: bi('შედი შიგნით ↗ · როცა საიტი სრულფასოვანი პროგრამაა', 'Enter Inside ↗ · Component Architecture'),
        mentalModel: bi('Figma, Gmail, YouTube და ონლაინ-ბანკი უბრალო ტექსტური გვერდები აღარაა — ეს რთული აპლიკაციებია, რომლებიც ლეგოს კუბიკებივით (კომპონენტებით) იწყობა React-ისა და TypeScript-ის დახმარებით.', 'Modern web apps like Gmail, Figma, or online banking assemble from reusable LEGO-like UI components powered by React and TypeScript.'),
        aiEra: {
          tradeoffs: list([['არ სჭირდება დაყენება (Install) — ბმულს ხსნი და ნებისმიერ კომპიუტერზე მუშაობს.', 'Zero installation required — open a URL on any OS and start working immediately.']]),
          watchOut: list([['ზედმეტად გართულებული ვებ-აპი ნელ ინტერნეტზე დიდხანს იტვირთება.', 'Over-engineered bundles load slowly on weak mobile connections.']]),
          checkAi: list([['ორჯერ დააკლიკე, რომ ჩახვიდე თანამედროვე ვებ-აპების (React/TS/Next.js) შიდა 3D სამყაროში!', 'Double-click to fly down into the Level-2 Modern Web Apps (React & TS) 3D World!']]),
        },
        lessons: ['react-introduction.html', 'typescript-basics.html', 'nextjs-rendering-overview.html'],
      },
      {
        id: 'cookies-cache', kind: 'ssd', color: '#2ed3bd', pos: [0, 1.3, 4.7], radius: 0.72,
        title: bi('ქუქიები (Cookies) და ბრაუზერის მეხსიერება', 'Cookies, Cache & Storage'),
        role: bi('როგორ ახსოვს საიტს შენი ანგარიში და კალათა', 'How Sites Remember Your Login & Cart'),
        mentalModel: bi('სერვერს თავისთავად მოკლე მეხსიერება აქვს. რომ არ მოგიწიოს პაროლის ჩაწერა ყოველ კლიკზე, ბრაუზერი ინახავს პატარა ბილეთს (Cookie / Storage), ხოლო სურათებს იმახსოვრებს ქეშში (Cache) სწრაფი გახსნისთვის.', 'Cookies act like a wristband ticket so a site recognizes you across clicks, while browser Cache saves images locally so pages reopen fast.'),
        aiEra: {
          tradeoffs: list([['საჭირო ქუქი ინახავს შესვლას და ენას; სარეკლამო (Third-party) ქუქი კი გაკვირდება სხვადასხვა საიტზე.', 'First-party cookies keep you signed in; third-party tracking cookies follow ad profiles.']]),
          watchOut: list([['სხვის კომპიუტერზე აუცილებლად გამოიყენე Incognito (სტუმრის) ფანჯარა, რომელიც დახურვისას ქუქიებს შლის!', 'On shared computers, always use Guest/Incognito mode so session cookies vanish when closed!']]),
          checkAi: list([['თუ საიტი ძველ ვერსიას აჩვენებს, ქეშის განახლება (Ctrl+Shift+R) ახალ ფაილებს მოიტანს.', 'Hard refresh (Ctrl+Shift+R) bypasses stale browser cache.']]),
        },
        lessons: ['web-storage.html'],
      },
    ],
    links: [
      ['url-http', 'html-node', 'down'], ['html-node', 'css-node', 'read'],
      ['html-node', 'js-node', 'cpu'], ['css-node', 'js-node', 'gpu'],
      ['js-node', 'webapp-node', 'write'], ['js-node', 'cookies-cache', 'ram'],
    ],
  },

  // =========================================================================
  // LEVEL 1 — 7. PROGRAMS & CODE (HOW SOFTWARE IS BUILT)
  // =========================================================================
  code: {
    id: 'code',
    parent: 'macro',
    layout: 'hub',
    title: bi('პროგრამები და კოდი — იდეიდან აპლიკაციამდე', 'Programs & Code — From Idea to Working App'),
    subtitle: bi('როგორ ვასწავლით კომპიუტერს საქმის კეთებას და რა როლი აქვს ადამიანს AI-ს ეპოქაში', 'How Humans Instruct Machines and Build Software Together'),
    summary: bi(
      'კოდი არ არის უცხოპლანეტური შიფრი — ეს არის ნათლად ჩამოყალიბებული აზრი და წესები. დღეს AI წერს სტრიქონებს, ადამიანი კი ქმნის ხედვას, არქიტექტურას და ხარისხს.',
      'Code is structured human thought. Even as AI writes syntax, human engineers design the system, verify edge cases, and solve real human problems.',
    ),
    camera: { pos: [0, 7.6, 18.6], at: [0, 1.5, 0] },
    ring: { rx: 4.9, rz: 3.4, y: 0.55 },
    metrics: [
      { id: 'clarity', label: bi('არქიტექტურის სიცხადე', 'Architecture Clarity'), unit: '%', color: 'read', base: 96, max: 100, warnBelow: 60 },
      { id: 'bugs', label: bi('გაპარული შეცდომები', 'Escaped Bugs'), unit: '', color: 'write', base: 0, max: 12, warn: 1 },
      { id: 'speed', label: bi('შესრულების დრო', 'Execution Time'), unit: 'მწმ', color: 'cpu', base: 4, max: 500, warn: 120 },
      { id: 'apps', label: bi('მზა სასწავლო პროექტები', 'Live Demo Apps'), unit: '', color: 'gpu', base: 7, max: 7, staticText: '7 აპი' },
    ],
    nodes: [
      {
        id: 'algorithm', kind: 'compass', color: '#f9cc21', pos: [-5.2, 1.6, 1.6], radius: 0.78,
        title: bi('ალგორითმი (ზუსტი რეცეპტი)', 'Algorithm (Step-by-Step Recipe)'),
        role: bi('პირობები (თუ…) · გამეორება · ლოგიკა', 'If/Else Decisions · Loops · Logic'),
        mentalModel: bi('ჩაის მომზადების რეცეპტიც ალგორითმია: 1) აადუღე წყალი, 2) თუ შაქარი გინდა — დაამატე, 3) დაასხი. ნებისმიერი პროგრამა სულ სამი აგურით შენდება: თანმიმდევრობა, არჩევანი („თუ…“) და გამეორება (ციკლი).', 'A cooking recipe is an algorithm! Every program on Earth is built from three simple bricks: sequence (step 1, step 2), choice (if/else), and repetition (loops).'),
        aiEra: {
          tradeoffs: list([['ჭკვიანური ალგორითმი მილიონ ჩანაწერში წამის მეასედში პოულობს პასუხს (როგორც ლექსიკონის შუაზე გადაშლა!).', 'A smart search algorithm finds 1 name in a million in 20 steps instead of 1,000,000!']]),
          watchOut: list([['გაუთავებელი გამეორება (გამოსვლის პირობის დავიწყება) პროგრამას სამუდამოდ ჭედავს.', 'A loop without a clear stopping condition runs forever (infinite loop).']]),
          checkAi: list([['პროგრამირება პირველ რიგში ამოცანის მარტივ ნაბიჯებად დაშლის ხელოვნებაა.', 'Engineering starts with breaking a messy problem into crystal-clear steps.']]),
        },
        lessons: ['javascript-basics.html', 'debugging-algorithms.html'],
      },
      {
        id: 'languages', kind: 'jit', color: '#c58bff', pos: [-2.4, 2.3, -2.8], radius: 0.78,
        title: bi('პროგრამირების ენები და თარჯიმანი', 'Languages & Translators'),
        role: bi('Python · JavaScript · C# · კომპილატორი', 'Human Code → Translator → 0 and 1'),
        mentalModel: bi('რადგან 01101001-ის წერა ადამიანისთვის ტანჯვაა, შევქმენით გასაგები ენები (`if (balance >= price) buy()`). სპეციალური პროგრამა — კომპილატორი ან JIT ძრავა — ამ ტექსტს წამში თარგმნის პროცესორის ბინარულ ენაზე.', 'Humans write readable instructions (`if (balance >= price)`), and a Compiler or JIT engine translates them into fast binary machine code.'),
        aiEra: {
          tradeoffs: list([['სხვადასხვა ენა სხვადასხვა ხელსაწყოა: JS/TS ვებისთვის, Python მონაცემებისა და AI-სთვის, C++/Rust სისტემური სისწრაფისთვის.', 'Different languages are different tools: JS/TS for the Web, Python for AI/data, Rust/C++ for raw engines.']]),
          watchOut: list([['ენების სინტაქსი იცვლება, მაგრამ არქიტექტურული აზროვნება ყველგან ერთია!', 'Syntax changes every few years; system thinking lasts your entire career!']]),
          checkAi: list([['როცა საფუძველი გესმის, ახალი ენის ან AI ინსტრუმენტის ათვისება დღეების საქმეა.', 'Once you grasp core concepts, picking up any new language takes days, not years.']]),
        },
        lessons: ['how-code-runs.html'],
      },
      {
        id: 'bugs-test', kind: 'shield', color: '#ff6f5e', pos: [2.4, 2.3, -2.8], radius: 0.76,
        title: bi('ბაგები, ტესტირება და ხარისხი', 'Bugs, Testing & Quality'),
        role: bi('რატომ ცდება პროგრამა და როგორ ვამოწმებთ', 'Finding Mistakes Before Users Do'),
        mentalModel: bi('1947 წელს გიგანტურ კომპიუტერში ნამდვილი პეპელა (Bug) გაიჭედა და შეფერხებას „ბაგი“ დაარქვეს! დღეს ავტომატური ტესტები ამოწმებს პროგრამას ყველა უცნაურ შემთხვევაზე გაშვებამდე.', 'In 1947 engineers found an actual moth stuck in a relay — coining "debugging"! Today automated tests verify edge cases before users ever hit them.'),
        aiEra: {
          tradeoffs: list([['AI-მ შეიძლება წამში დაწეროს კოდი, რომელიც ჩვეულებრივ შემთხვევაზე მუშაობს, მაგრამ ცარიელ ან დიდ მონაცემზე იმსხვრევა.', 'AI generates happy-path code fast, making human edge-case testing indispensable.']]),
          watchOut: list([['გაუტესტავი ცვლილების პირდაპირ მომხმარებლებთან გაშვება პარასკევ საღამოს!', 'Shipping untested changes straight to live users!']]),
          checkAi: list([['ხელმისაწვდომობა (A11y) და სისწრაფე (Performance) ხარისხიანი პროდუქტის საზომია.', 'Speed and accessibility for all users define real software craftsmanship.']]),
        },
        lessons: ['debugging-algorithms.html', 'accessibility.html', 'performance-optimization.html'],
      },
      {
        id: 'git-team', kind: 'git', color: '#42acd2', pos: [5.2, 1.6, 1.6], radius: 0.78,
        title: bi('გუნდი, დიზაინი და Git (დროის მანქანა)', 'Teams, Design & Git Time Machine'),
        role: bi('UX დიზაინერი · დეველოპერი · Git ისტორია', 'Design Thinking · Git Branches · Teamwork'),
        mentalModel: bi('თანამედროვე აპს მარტო ერთი ადამიანი იშვიათად ქმნის: ჯერ UX დიზაინი იკვლევს რა სჭირდება ადამიანს, შემდეგ დეველოპერები მუშაობენ Git-ით — რომელიც ინახავს ყველა ცვლილების ისტორიას და გაძლევს საშუალებას ნებისმიერ ძველ ვერსიაზე დაბრუნდე!', 'Products start with human-centered UX design, while Git acts as a time machine saving every code change and letting teammates work on separate branches safely.'),
        aiEra: {
          tradeoffs: list([['ცალკე ბრენჩზე მუშაობა (ზუსტად ისე, როგორც ეს პროექტი `frontend-world` ბრენჩზე ავაწყვეთ!) იცავს მთავარ ვერსიას.', 'Working on isolated branches (just like we built this on `frontend-world`!) keeps main safe.']]),
          watchOut: list([['მომხმარებლის საჭიროების გაგების გარეშე პირდაპირ კოდის წერა ყველაზე ძვირი შეცდომაა.', 'Building features nobody asked for is the most expensive mistake in tech.']]),
          checkAi: list([['ჯერ ესკიზი (Wireframe) და ამოცანა, შემდეგ არქიტექტურა, ბოლოს კოდი.', 'Sketch & validate the flow first, architect second, generate code third.']]),
        },
        lessons: ['it-ecosystem-roles.html', 'design-thinking-intro.html', 'user-research.html', 'wireframing.html', 'git-workflow.html', 'team-collaboration.html'],
      },
      {
        id: 'projects-hub', kind: 'projects', color: '#2ed3bd', pos: [0, 1.7, 0.8], radius: 0.90,
        title: bi('7 მზა სასწავლო აპლიკაცია (გაუშვი ლაივში!)', '7 Playable Mini-Apps (Try Live!)'),
        role: bi('თამაშები, ქვიზი, Dark Mode და ვებ-გვერდები', 'Games, Quiz, Dark Mode & Web Pages'),
        mentalModel: bi('ნახე როგორ გამოიყურება და მუშაობს რეალური პატარა პროგრამები: Snake თამაში, მეხსიერების ბარათები, ქვიზ-აპლიკაცია, Tic-Tac-Toe, Dark Mode და ადაპტიური გვერდი — თითოეული აქვე იხსნება!', 'Open and play 7 complete mini-applications right inside this window to see how HTML, CSS, JS, and React combine into real products!'),
        aiEra: {
          tradeoffs: list([['პატარა დასრულებული პროექტი 10 წაკითხულ თეორიაზე მეტ ცოდნას გაძლევს.', 'Inspecting and tweaking a real working mini-app teaches faster than passive reading.']]),
          watchOut: list([['ნუ შეგეშინდება კოდის შეცვლის — ექსპერიმენტი საუკეთესო მასწავლებელია.', 'Never be afraid to experiment and break things in a sandbox — that is how intuition grows.']]),
          checkAi: list([['მარჯვენა პანელიდან დააჭირე „გაუშვი პროექტი“ ნებისმიერ მათგანზე!', 'Click "Launch Project" on the right panel to try any of the 7 apps live!']]),
        },
        lessons: [],
        projects: academy.projects.map(p => p.h),
      },
    ],
    links: [
      ['algorithm', 'languages', 'cpu'], ['languages', 'projects-hub', 'write'],
      ['bugs-test', 'projects-hub', 'gpu'], ['git-team', 'projects-hub', 'live'],
      ['algorithm', 'bugs-test', 'read'],
    ],
  },

  // =========================================================================
  // LEVEL 1 — 8. ARTIFICIAL INTELLIGENCE (HOW AI REALLY WORKS)
  // =========================================================================
  ai: {
    id: 'ai',
    parent: 'macro',
    layout: 'orbital',
    title: bi('ხელოვნური ინტელექტი (AI) — შიგნიდან', 'Artificial Intelligence — Under the Hood'),
    subtitle: bi('არანაირი მისტიკა: როგორ კითხულობს, ითვლის და წერს პასუხს თანამედროვე AI', 'No Mysticism: How Modern AI Reads, Predicts, and Assists Humans'),
    summary: bi(
      'კლასიკურ პროგრამას ადამიანი უწერს წესებს; AI კი თვითონ პოულობს კანონზომიერებებს მილიარდობით მაგალითზე დაკვირვებით.',
      'Traditional programs follow hand-written rules; AI learns statistical patterns from billions of examples.',
    ),
    camera: { pos: [0, 7.6, 18.6], at: [0, 1.5, 0] },
    ring: { rx: 4.8, rz: 3.3, y: 0.55 },
    metrics: [
      { id: 'tokens', label: bi('გენერაციის სიჩქარე', 'Generation Speed'), unit: 'ტოკენი/წმ', color: 'live', base: 68, max: 160, warnBelow: 15 },
      { id: 'ctx', label: bi('მეხსიერების ფანჯარა (Context)', 'Context Used'), unit: '%', color: 'ram', base: 24, max: 100, warn: 88 },
      { id: 'trust', label: bi('პასუხის სანდოობა', 'Fact Reliability'), unit: '%', color: 'read', base: 94, max: 100, warnBelow: 65 },
      { id: 'gpus', label: bi('Data Center GPU ძალა', 'GPU Compute'), unit: '%', color: 'gpu', base: 76, max: 100, warn: 96 },
    ],
    nodes: [
      {
        id: 'training', kind: 'db', color: '#42acd2', pos: [-5.0, 1.6, 1.6], radius: 0.78,
        title: bi('1. მონაცემებზე სწავლა (Training)', '1. Learning from Data (Training)'),
        role: bi('წიგნები · სტატიები · კოდი · კანონზომიერებები', 'Books · Articles · Code · Patterns'),
        mentalModel: bi('ბავშვს კატის ცნობას ფორმულებით ვერ ასწავლი — აჩვენებ ასობით ფოტოს და ტვინი თვითონ იჭერს საერთო ნიშნებს. ზუსტად ასე, AI თვეების განმავლობაში კითხულობს ტექსტებსა და კოდს და სწავლობს სიტყვებსა და იდეებს შორის კავშირებს.', 'Instead of hand-coded rules, AI trains for months across billions of sentences and code files, adjusting billions of numerical weights to capture how concepts relate.'),
        aiEra: {
          tradeoffs: list([['გაწვრთნა მილიონობით დოლარი და ათასობით GPU ჯდება; უკვე გაწვრთნილი მოდელის გამოყენება კი წამებია.', 'Training a frontier model takes thousands of GPUs for months; asking it a question takes a second.']]),
          watchOut: list([['თუ სასწავლო მასალაში შეცდომა ან მიკერძოება იყო, მოდელიც იმეორებს მას.', 'Biases or errors in training data echo in the model’s answers.']]),
          checkAi: list([['მოდელმა იცის ზოგადი სამყარო, მაგრამ შენი კონკრეტული ამოცანა შენ უნდა აუხსნა.', 'The model brings broad world patterns; you bring specific goals and context.']]),
        },
        lessons: ['it-ecosystem-roles.html'],
      },
      {
        id: 'tokens', kind: 'queue', color: '#f9cc21', pos: [-2.0, 2.3, -2.8], radius: 0.76,
        title: bi('2. ტოკენები და მნიშვნელობის სივრცე', '2. Tokens & Meaning Vectors'),
        role: bi('სიტყვების ნაწილები → კოორდინატები', 'Word Pieces → Numerical Coordinates'),
        mentalModel: bi('კომპიუტერს სიტყვები არ ესმის, ამიტომ ტექსტი იჭრება პატარა ნაწილებად — „ტოკენებად“ — და თითოეულს ენიჭება კოორდინატები მრავალგანზომილებიან რუკაზე, სადაც მსგავსი აზრის სიტყვები („მეფე“, „დედოფალი“; ან ქართული „ძაღლი“ და ინგლისური „dog“) ერთმანეთის გვერდით დგას!', 'Text splits into word-pieces (Tokens) mapped into a geometric space where similar ideas ("ძაღლი" and "dog") sit right next to each other!'),
        aiEra: {
          tradeoffs: list([['Context Window არის მოდელის „სამუშაო მაგიდა“ — რამდენ ტექსტს იტევს ერთ საუბარში.', 'The Context Window is the AI’s short-term RAM for your current conversation.']]),
          watchOut: list([['ძალიან გრძელ და არეულ საუბარში მოდელს უჭირს მთავარ დეტალზე ფოკუსირება.', 'Stuffing messy, contradictory walls of text degrades reasoning precision.']]),
          checkAi: list([['ახალი თემის დაწყებისას ახალი სუფთა ჩატის გახსნა ბევრად უკეთეს პასუხს იძლევა.', 'Start a fresh conversation when switching to an unrelated topic.']]),
        },
        lessons: ['binary-data-representation.html'],
      },
      {
        id: 'neural-gpu', kind: 'atom', color: '#c58bff', pos: [0, 1.7, 0.4], radius: 0.92,
        title: bi('3. ნეირონული ქსელი GPU-ზე', '3. Neural Network on GPUs'),
        role: bi('ყურადღების მექანიზმი (Attention) · შემდეგი ტოკენი', 'Attention · Predicting Step-by-Step'),
        mentalModel: bi('შენს კითხვაზე პასუხისას AI მთელ წინადადებას ერთბაშად კი არ იღებს უჯრიდან — ის GPU-ზე მილიარდობით გამრავლებით ითვლის ყველაზე სავარაუდო პირველ ტოკენს, ამატებს მას, მერე ითვლის მეორეს და ასე სიტყვა-სიტყვით აშენებს აზრს!', 'AI generates answers one token at a time, weighing every word in your prompt (Attention) across massive GPU matrices.'),
        aiEra: {
          tradeoffs: list([['ფიქრის რეჟიმი (Reasoning) აძლევს მოდელს დროს, პასუხამდე შუალედური ნაბიჯები შეამოწმოს.', 'Step-by-step reasoning lets models check logic before committing to a final answer.']]),
          watchOut: list([['ერთსა და იმავე კითხვაზე შეიძლება ოდნავ განსხვავებული ფორმულირებით გიპასუხოს — ეს ალბათური სისტემაა.', 'Because generation is probabilistic, wording can vary slightly across runs.']]),
          checkAi: list([['სწორედ ამიტომ მოდის AI-ს პასუხი ეკრანზე ნაკადად, სიტყვა-სიტყვით!', 'That token-by-token loop is why AI responses stream onto your screen live!']]),
        },
        lessons: ['computer-hardware-boot.html'],
      },
      {
        id: 'hallucination', kind: 'shield', color: '#ff4f9a', pos: [2.4, 2.3, -2.8], radius: 0.76,
        title: bi('4. ჰალუცინაცია vs ფაქტების ძიება', '4. Hallucinations & Fact Grounding'),
        role: bi('რატომ იგონებს ზოგჯერ და როგორ დავაზღვიოთ', 'Why AI Invents Things & How Search Fixes It'),
        mentalModel: bi('რადგან AI „შემდეგი დამაჯერებელი სიტყვის“ ოსტატია, როცა ზუსტი ფაქტი არ იცის, შეიძლება ძალიან თავდაჯერებული ტონით გამოიგონოს თარიღი ან ბმული! როცა მას რეალურ დოკუმენტს ან ვებ-ძებნას მივაწვდით, შეცდომა მკვეთრად მცირდება.', 'Because AI optimizes for plausible continuation, it can confidently invent missing facts — unless grounded with real documents or search tools.'),
        aiEra: {
          tradeoffs: list([['კრეატიულ იდეებში თავისუფლება პლუსია; სამედიცინო, იურიდიულ და ფინანსურ ფაქტებში კი გადამოწმება აუცილებელია!', 'Creativity loves imagination; legal, medical, and engineering facts demand verification!']]),
          watchOut: list([['დამაჯერებელი და გამართული ქართული/ინგლისური არ ნიშნავს, რომ ფაქტი 100% სიმართლეა!', 'Polished, confident prose does not guarantee factual accuracy!']]),
          checkAi: list([['ქვემოთ ჩართე „უცნობი კითხვა წყაროს გარეშე“ და ნახე ჰალუცინაციის ეფექტი!', 'Toggle "No Grounding Source" below to watch hallucination risk spike!']]),
        },
        lessons: ['debugging-algorithms.html'],
      },
      {
        id: 'human-ai', kind: 'compass', color: '#2ed3bd', pos: [5.0, 1.6, 1.6], radius: 0.78,
        title: bi('5. ადამიანი + AI (მომავლის უნარი)', '5. Human + AI Partnership'),
        role: bi('არქიტექტორი ხარ შენ, შემსრულებელი — AI', 'You Are the Architect; AI Is the Lever'),
        mentalModel: bi('კალკულატორის გამოჩენას მათემატიკა არ გაუუქმებია — ადამიანი გაათავისუფლა რუტინული გამრავლებისგან. AI გათავისუფლებს შაბლონური კოდისა და ტექსტის წერისგან, მაგრამ მიზანს, სისტემის არქიტექტურას, გემოვნებასა და პასუხისმგებლობას ვერავინ შეგიცვლის!', 'Calculators did not replace math — they freed humans from long division. AI frees you from boilerplate syntax so you can focus on architecture, judgment, and vision!'),
        aiEra: {
          tradeoffs: list([['რაც უფრო კარგად გესმის როგორ მუშაობს ციფრული სამყარო, მით 10-ჯერ უკეთესად მართავ AI-ს.', 'Understanding how systems actually work makes you 10× more effective at directing AI.']]),
          watchOut: list([['შედეგის წაუკითხავად და გაუაზრებლად გადაგზავნა.', 'Forwarding or deploying AI output you do not understand yourself.']]),
          checkAi: list([['საუკეთესო ფორმულა: მკაფიო კონტექსტი → AI-ს ვერსია → კრიტიკული შემოწმება.', 'Winning loop: Crisp human brief → AI draft → informed human verification.']]),
        },
        lessons: ['it-ecosystem-roles.html'],
      },
    ],
    links: [
      ['training', 'tokens', 'read'], ['tokens', 'neural-gpu', 'cpu'],
      ['neural-gpu', 'hallucination', 'write'], ['hallucination', 'human-ai', 'gpu'],
      ['human-ai', 'tokens', 'input'],
    ],
  },

  // =========================================================================
  // LEVEL 1 — 9. SECURITY & DIGITAL PRIVACY
  // =========================================================================
  security: {
    id: 'security',
    parent: 'macro',
    layout: 'hub',
    title: bi('უსაფრთხოება და პირადი მონაცემები', 'Digital Security & Privacy'),
    subtitle: bi('როგორ დავიცვათ თავი და ანგარიშები მარტივი, გააზრებული წესებით', 'How Encryption, Passwords, and Awareness Keep You Safe Online'),
    summary: bi(
      'ციფრული უსაფრთხოება სახლის კარის ჩაკეტვას ჰგავს: 4 ძირითადი პრინციპის გაგებით თავიდან იცილებ საფრთხეების 99%-ს.',
      'Digital safety works like locking your front door: understanding four simple mechanisms blocks 99% of real-world threats.',
    ),
    camera: { pos: [0, 7.5, 18.2], at: [0, 1.4, 0] },
    ring: { rx: 4.7, rz: 3.2, y: 0.55 },
    metrics: [
      { id: 'shield', label: bi('დაცვის დონე', 'Protection Level'), unit: '%', color: 'read', base: 98, max: 100, warnBelow: 65 },
      { id: 'enc', label: bi('არხის დაშიფვრა', 'Encryption'), unit: '', color: 'gpu', base: 1, max: 1, staticText: 'TLS 1.3' },
      { id: 'risk', label: bi('რისკის ინდექსი', 'Threat Exposure'), unit: '%', color: 'write', base: 4, max: 100, warn: 35 },
    ],
    nodes: [
      {
        id: 'https-lock', kind: 'shield', color: '#3fdc7f', pos: [-4.4, 1.6, 1.4], radius: 0.82,
        title: bi('HTTPS და დაშიფვრა (ბოქლომი)', 'HTTPS & Encryption (The Padlock)'),
        role: bi('საიდუმლო კონვერტი ღია ქსელში', 'Sealed Envelope Over Public Wires'),
        mentalModel: bi('დაშიფვრის გარეშე (HTTP) შენი პაროლი ღია საფოსტო ბარათივით მიდის — გზად ნებისმიერ როუტერს შეუძლია წაკითხვა. HTTPS მათემატიკური გასაღებით კეტავს ტექსტს ისე, რომ მხოლოდ შენმა ბრაუზერმა და ნამდვილმა სერვერმა გახსნან.', 'Plain HTTP is an open postcard readable along the wire. HTTPS scrambles every byte mathematically so only your browser and the destination server can read it.'),
        aiEra: {
          tradeoffs: list([['ბოქლომი ამბობს, რომ გზა დაშიფრულია — მაგრამ მაინც უნდა დახედო, ნამდვილ საიტზე ხარ თუ ყალბზე!', 'The padlock means the pipe is encrypted — still check the domain name to be sure who is at the other end!']]),
          watchOut: list([['არასოდეს შეიყვანო პაროლი ან ბარათი საიტზე, რომელსაც ბრაუზერი აწერს „Not Secure“.', 'Never enter passwords or card details on an unencrypted "Not Secure" HTTP page.']]),
          checkAi: list([['WhatsApp/Signal-ის End-to-End დაშიფვრისას მესიჯს თვითონ კომპანიის სერვერიც ვერ კითხულობს.', 'End-to-end encryption means not even the messaging company’s own servers can read your chat.']]),
        },
        lessons: ['web-fundamentals.html', 'deployment.html'],
      },
      {
        id: 'passwords-2fa', kind: 'gate', color: '#f9cc21', pos: [0, 1.8, -2.6], radius: 0.82,
        title: bi('პაროლები და 2-ფაქტორიანი დაცვა (2FA)', 'Passwords & Two-Factor Auth (2FA)'),
        role: bi('გრძელი პაროლი · Password Manager · კოდი ტელეფონზე', 'Unique Passwords + Second Key'),
        mentalModel: bi('ყველა საიტზე ერთი და იგივე პაროლის დაყენება იგივეა, სახლის, მანქანის და სამსახურის კარს ერთი გასაღები ჰქონდეს — ერთი პატარა საიტი თუ გატყდა, ყველგან შევლენ! 2FA კი მეორე საკეტია შენს ტელეფონში.', 'Reusing one password everywhere means a leak on one small forum unlocks your email and bank. Password Managers + 2FA stop credential stuffing cold.'),
        aiEra: {
          tradeoffs: list([['4 შემთხვევითი სიტყვისგან შედგენილი ფრაზა ბევრად ძლიერია და ადვილი დასამახსოვრებელი, ვიდრე `P@ss123`!', 'A long passphrase or Password Manager beats short tricky passwords every time.']]),
          watchOut: list([['SMS კოდის სხვისთვის კარნახი — ნამდვილი ბანკი ან მხარდაჭერა კოდს არასოდეს გკითხავს!', 'Never read a 2FA code aloud to anyone calling or messaging you — real support never asks for it!']]),
          checkAi: list([['პირველ რიგში 2FA ჩართე მთავარ ელფოსტაზე — რადგან ფოსტით ხდება ყველა სხვა პაროლის აღდგენა!', 'Protect your primary email with 2FA first — email controls password resets for everything else!']]),
        },
        lessons: ['react-supabase-auth.html'],
      },
      {
        id: 'phishing', kind: 'form', color: '#ff4f9a', pos: [4.4, 1.6, 1.4], radius: 0.80,
        title: bi('ფიშინგი (ყალბი ბმულების ხაფანგი)', 'Phishing & Social Engineering'),
        role: bi('„სასწრაფოდ დაადასტურეთ ბარათი!“ · ყალბი დომენი', 'Urgency Tricks & Fake Login Pages'),
        mentalModel: bi('კიბერშეტევების უმეტესობა ტექნიკური გატეხვა კი არა, ფსიქოლოგიური ხრიკია: გწერენ სასწრაფო მესიჯს („ანგარიში დაგებლოკებათ!“) და გაძლევენ ნამდვილთან მიმსგავსებულ ბმულს, სადაც შენივე ხელით წერ პაროლს.', 'Phishing hacks human panic rather than computers: an urgent message lures you onto a lookalike page where you type your own password into the attacker’s form.'),
        aiEra: {
          tradeoffs: list([['5 წამით დაპაუზება და მისამართის შემოწმება ნებისმიერ ფიშინგს აუვნებელყოფს.', 'Pausing 5 seconds to inspect the real domain name defeats phishing attempts.']]),
          watchOut: list([['AI-ს დახმარებით დღეს ყალბი წერილები უშეცდომო ქართულით და ნაცნობის ხმითაც კი იქმნება!', 'Modern AI lets scammers write flawless messages — verify urgent money requests via a separate call!']]),
          checkAi: list([['საეჭვო ბმულზე დაჭერის ნაცვლად, თვითონ აკრიფე ბანკის ან სერვისის მისამართი ბრაუზერში.', 'Type your bank’s address directly in the browser instead of clicking message links.']]),
        },
        lessons: ['html-links-media.html'],
      },
      {
        id: 'malware', kind: 'box', color: '#42acd2', pos: [0, 1.5, 3.2], radius: 0.76,
        title: bi('ვირუსები, ანტივირუსი და განახლებები', 'Malware, Antivirus & Updates'),
        role: bi('უცნობი .exe ფაილები · Sandbox · Defender', 'Untrusted Downloads · OS Protection'),
        mentalModel: bi('ვირუსი ჩვეულებრივი მავნე პროგრამაა, რომელიც ხშირად „უფასო გატეხილ თამაშს“ ან საეჭვო ფაილს მოჰყვება. თანამედროვე OS-ს უკვე ჩაშენებული აქვს ძლიერი მცველი (მაგ. Windows Defender), რომელიც ფაილებს გაშვებამდე ამოწმებს.', 'Malware is simply a malicious program disguised inside pirated downloads or email attachments. Built-in OS defenders and regular updates block known exploits.'),
        aiEra: {
          tradeoffs: list([['ოფიციალური წყაროებიდან პროგრამების ჩამოტვირთვა და ავტო-განახლება ყველაზე საიმედო ფარია.', 'Installing software only from official sources + automatic OS updates beats paid antivirus bloat.']]),
          watchOut: list([['ბრაუზერში ამომხტარი ყალბი ფანჯარა „თქვენს კომპიუტერში 5 ვირუსია! გადმოწერეთ გამწმენდი“ — თვითონ ეგ არის ხაფანგი!', 'Browser popups shouting "5 viruses detected, download cleaner!" are fake ads — just close the tab!']]),
          checkAi: list([['ეჭვის შემთხვევაში არ გაუშვა უცნობი `.exe` ან `.zip` დანართი.', 'Never run unexpected `.exe` or `.scr` email attachments.']]),
        },
        lessons: ['operating-systems-processes.html'],
      },
    ],
    links: [
      ['passwords-2fa', 'https-lock', 'cpu'], ['phishing', 'passwords-2fa', 'write'],
      ['malware', 'https-lock', 'read'], ['https-lock', 'malware', 'gpu'],
    ],
  },

  // =========================================================================
  // LEVEL 2 (INSIDE BROWSER) — DEEP WORLDS FOR WEB & FRONTEND LECTURES!
  // =========================================================================
  html: {
    id: 'html',
    parent: 'browser',
    layout: 'tree',
    title: bi('HTML და DOM ხე (დონე 2)', 'HTML & DOM Tree (Level 2)'),
    subtitle: bi('ბრაუზერის შიგნით · როგორ იქცევა ტეგები ცოცხალ DOM და Accessibility ხედ', 'Inside the Browser · Tags to Live DOM & Accessibility Tree'),
    summary: bi('აქ ჩანს როგორ კითხულობს ბრაუზერი HTML დოკუმენტს: პარსერი, <head>/SEO, DOM ხე, სემანტიკური Landmarks, მედია და ფორმები.', 'Explore how the browser parses HTML into the live DOM tree, SEO metadata, semantic landmarks, media, and forms.'),
    camera: { pos: [0, 7.4, 18.2], at: [0, 1.5, 0] },
    ring: { rx: 4.8, rz: 3.3, y: 0.55 },
    metrics: [
      { id: 'parse', label: bi('პარსინგის დრო', 'Parse Time'), unit: 'მწმ', color: 'up', base: 18, max: 400, warn: 120 },
      { id: 'nodes', label: bi('DOM ელემენტები', 'DOM Nodes'), unit: '', color: 'read', base: 240, max: 2000, warn: 1400 },
      { id: 'cls', label: bi('გვერდის ხტუნაობა (CLS)', 'Layout Shift'), unit: '', color: 'cpu', base: 0.01, max: 0.5, warn: 0.1 },
      { id: 'a11y', label: bi('ხელმისაწვდომობა', 'Accessibility'), unit: '%', color: 'gpu', base: 98, max: 100, warnBelow: 75 },
    ],
    nodes: [
      {
        id: 'parser', kind: 'parser', color: '#ff6f5e', pos: [-5.2, 1.4, 1.6], radius: 0.76,
        title: bi('HTML პარსერი', 'HTML Parser'), role: bi('ტექსტი → ტოკენები → ხე', 'Text → Tokens → Tree'),
        mentalModel: bi('ბრაუზერი HTML-ს ზემოდან ქვემოთ კითხულობს და ტეგებისგან ხეს აშენებს. არასწორად ჩასმული სკრიპტი აჩერებს კითხვას.', 'Streams HTML top-to-bottom into DOM nodes; blocking scripts pause parsing unless marked `defer`.'),
        aiEra: { tradeoffs: list([['`<script defer>` ტვირთავს JS-ს ფონურად HTML-ის გაჩერების გარეშე.', '`defer` downloads scripts without halting HTML parsing.']]), watchOut: list([['`<!DOCTYPE html>`-ის გამოტოვება.', 'Missing DOCTYPE declaration.']]), checkAi: list([['შეამოწმე სწორი ტეგების ჩადგმა და `defer`.', 'Check valid tag nesting and script `defer`.']]) },
        lessons: ['web-fundamentals.html', 'html-basics.html'],
      },
      {
        id: 'head', kind: 'shield', color: '#c58bff', pos: [-2.8, 2.4, -2.6], radius: 0.72,
        title: bi('<head>, Meta და SEO', '<head>, Meta & SEO'), role: bi('გვერდის პასპორტი · UTF-8 · Open Graph', 'Page Passport · UTF-8 · Social Cards'),
        mentalModel: bi('უხილავი სათაურის ბლოკი, რომელიც Google-ს, სოციალურ ქსელებს და ტელეფონის ეკრანს უხსნის რა გვერდია ეს.', 'Invisible metadata telling browsers, search engines, and social previews how to handle the page.'),
        aiEra: { tradeoffs: list([['Open Graph ტეგები ლამაზ ბარათს აჩენს ბმულის გაზიარებისას.', 'Open Graph tags generate rich link preview cards.']]), watchOut: list([['ზუმის აკრძალვა მობილურზე (`user-scalable=no`).', 'Disabling pinch-to-zoom harms accessibility.']]), checkAi: list([['შეამოწმე `charset="UTF-8"`, `viewport` და `<title>`.', 'Verify UTF-8 charset, viewport, and unique title.']]) },
        lessons: ['html-head-seo.html'],
      },
      {
        id: 'dom', kind: 'tree', color: '#4aa3ff', pos: [0, 1.8, 0], radius: 0.90,
        title: bi('DOM ხე და ცხრილები', 'DOM Tree & Tables'), role: bi('ცოცხალი ელემენტების ხე მეხსიერებაში', 'Live Element Hierarchy in RAM'),
        mentalModel: bi('ყოველი ტეგი იქცევა ობიექტად ხეში (მშობელი → შვილები), რომელსაც CSS აფერადებს და JS ცვლის.', 'Every HTML element becomes a live node in RAM that CSS styles and JavaScript updates.'),
        aiEra: { tradeoffs: list([['სუფთა, მსუბუქი ხე სწრაფად იხატება.', 'Lean DOM trees style and paint faster.']]), watchOut: list([['ცხრილების (`<table>`) გამოყენება გვერდის დიზაინისთვის.', 'Using tables for page layout instead of tabular data.']]), checkAi: list([['ცხრილებში გამოიყენე `<th scope="col">`.', 'Include proper table headers with `scope`.']]) },
        lessons: ['html-basics.html', 'html-tables.html'],
      },
      {
        id: 'semantic', kind: 'layers', color: '#3fdc7f', pos: [2.8, 2.4, -2.6], radius: 0.76,
        title: bi('სემანტიკა და A11y', 'Semantics & Accessibility'), role: bi('header · nav · main · article · button', 'Meaningful Landmarks'),
        mentalModel: bi('მნიშვნელობის მქონე ტეგები (`<nav>`, `<main>`, `<button>`) გვერდს გასაგებს ხდის სქრინრიდერებისა და კლავიატურისთვის.', 'Semantic landmarks and native buttons give keyboard and screen-reader users effortless navigation.'),
        aiEra: { tradeoffs: list([['ნამდვილი `<button>` ავტომატურად მუშაობს `Enter`/`Space`-ით.', 'Real `<button>` elements include keyboard focus for free.']]), watchOut: list([['ყველაფრის `<div>`-ებით აწყობა (Div soup).', 'Building everything out of meaningless `<div>` tags.']]), checkAi: list([['შეცვალე `<div onclick>` ნამდვილი `<button>`-ით.', 'Replace clickable divs with `<button>` or `<a>`.']]) },
        lessons: ['semantic-html.html', 'accessibility.html'],
      },
      {
        id: 'forms-media', kind: 'form', color: '#f9cc21', pos: [0, 1.3, 4.2], radius: 0.78,
        title: bi('მედია, ფორმები და <dialog>', 'Media, Forms & Native UI'), role: bi('სურათები · ვალიდაცია · მოდალები', 'Images · Inputs · Modals'),
        mentalModel: bi('სურათები, ვიდეოები, შესავსები ველები (`<form>`) და ნეიტივ მოდალური ფანჯრები (`<dialog>`, `popover`).', 'Responsive images, accessible forms with native validation, and built-in `<dialog>` modals.'),
        aiEra: { tradeoffs: list([['სურათზე `width`/`height` იცავს გვერდს ხტუნაობისგან (CLS).', 'Image dimensions reserve space and prevent layout shifts.']]), watchOut: list([['`<input>`-ის დატოვება `<label>`-ის გარეშე.', 'Form inputs without linked `<label>` elements.']]), checkAi: list([['გამოიყენე ნეიტივ `<dialog>` და `alt` აღწერები.', 'Use native `<dialog>` and descriptive `alt` text.']]) },
        lessons: ['html-links-media.html', 'html-forms.html', 'html-interactive.html'],
      },
    ],
    links: [['parser', 'head', 'read'], ['parser', 'dom', 'write'], ['dom', 'semantic', 'gpu'], ['dom', 'forms-media', 'up']],
  },

  css: {
    id: 'css',
    parent: 'browser',
    layout: 'pipeline',
    title: bi('CSS და ეკრანზე ხატვა (დონე 2)', 'CSS & Render Pipeline (Level 2)'),
    subtitle: bi('ბრაუზერის შიგნით · კასკადი, Flexbox/Grid განლაგება და GPU 60fps ანიმაცია', 'Inside the Browser · Cascade, Box/Flex/Grid Layout & 60fps GPU Paint'),
    summary: bi('ნახე როგორ ითვლის ბრაუზერი თითოეული ყუთის ზომასა და ფერს წამში 60-ჯერ — და რა ანელებს ანიმაციას.', 'Trace how styles resolve into boxes, responsive grids, and silky 60fps GPU layers.'),
    camera: { pos: [0, 7.6, 18.8], at: [0, 1.4, 0] },
    ring: { rx: 5.0, rz: 3.3, y: 0.55 },
    metrics: [
      { id: 'fps', label: bi('კადრი წამში', 'Frame Rate'), unit: 'fps', color: 'read', base: 60, max: 60, warnBelow: 45 },
      { id: 'layout', label: bi('განლაგების დათვლა', 'Layout Time'), unit: 'მწმ', color: 'cpu', base: 1.8, max: 35, warn: 12 },
      { id: 'paint', label: bi('ფენები', 'Layers'), unit: '', color: 'gpu', base: 4, max: 40, warn: 18 },
    ],
    nodes: [
      {
        id: 'cascade', kind: 'gate', color: '#4aa3ff', pos: [-5.2, 1.5, 1.4], radius: 0.78,
        title: bi('კასკადი, ფერები და ერთეულები', 'Cascade, Colors & Units'), role: bi('სელექტორები · oklch · rem · შრიფტები', 'Selectors · Tokens · Typography'),
        mentalModel: bi('კასკადი წყვეტს რომელი წესი იმარჯვებს კონფლიქტისას, ცვლადები (`--color`) და `rem` ერთეულები კი მთელ დიზაინს ერთიან სისტემად კრავს.', 'The Cascade resolves competing rules while CSS variables and relative `rem` units unify typography and color.'),
        aiEra: { tradeoffs: list([['CSS ცვლადებით ღამის რეჟიმი 1 ხაზით ირთვება.', 'Custom properties power instant theme switching.']]), watchOut: list([['`!important`-ის ბოროტად გამოყენება.', 'Overusing `!important` breaks maintainability.']]), checkAi: list([['შეამოწმე ფერების კონტრასტი (მინ. 4.5:1).', 'Verify readable color contrast ratios.']]) },
        lessons: ['css-basics.html', 'css-colors.html', 'css-units.html', 'css-typography.html', 'css-pseudo-classes.html'],
      },
      {
        id: 'layout', kind: 'box', color: '#f9cc21', pos: [-1.2, 1.6, 2.2], radius: 0.86,
        title: bi('Box Model, Flexbox და CSS Grid', 'Box Model, Flexbox & Grid'), role: bi('ყუთების ზომები · 1D ზოლი · 2D ბადე', 'Geometry · 1D Rows · 2D Grids'),
        mentalModel: bi('ვებ-გვერდზე ყველაფერი მართკუთხა ყუთია. Flexbox აწყობს ელემენტებს მწკრივში, CSS Grid კი — სრულ ორგანზომილებიან ბადეში.', 'Every element is a box. Flexbox aligns 1D rows/columns; CSS Grid orchestrates 2D page layouts.'),
        aiEra: { tradeoffs: list([['`box-sizing: border-box` აადვილებს ზომების დათვლას.', '`border-box` makes sizing predictable.']]), watchOut: list([['ფიქსირებული სიგანეები, რომლებიც პატარა ეკრანზე გარეთ იჭრება.', 'Fixed pixel widths overflowing narrow screens.']]), checkAi: list([['გამოიყენე `gap` დაშორებებისთვის.', 'Use `gap` instead of fragile margin hacks.']]) },
        lessons: ['box-model.html', 'css-positioning.html', 'flexbox.html', 'css-grid.html'],
      },
      {
        id: 'responsive', kind: 'edge', color: '#2ed3bd', pos: [1.6, 2.3, -2.6], radius: 0.76,
        title: bi('ადაპტიური დიზაინი (Mobile-First)', 'Responsive Design'), role: bi('ტელეფონი · პლანშეტი · მონიტორი', 'Phones · Tablets · Desktops'),
        mentalModel: bi('`@media` და `@container` წესები საშუალებას აძლევს გვერდს წყალივით მოერგოს ნებისმიერი ზომის ეკრანს.', 'Media and Container Queries let layouts flow naturally onto any screen size.'),
        aiEra: { tradeoffs: list([['`srcset` ტელეფონს პატარა ფოტოს უგზავნის ტრაფიკის დასაზოგად.', '`srcset` sends lighter images to mobile users.']]), watchOut: list([['ჰორიზონტალური სქროლი 375px ტელეფონზე.', 'Horizontal scrollbars on mobile viewports.']]), checkAi: list([['ყოველთვის შეამოწმე მობილური ზომა.', 'Always test at 375px mobile width.']]) },
        lessons: ['responsive-design.html', 'responsive-images.html'],
      },
      {
        id: 'composite', kind: 'gpu', color: '#9484f0', pos: [5.0, 1.6, 1.4], radius: 0.82,
        title: bi('GPU ანიმაცია და CSS არქიტექტურა', 'GPU Animations & CSS Architecture'), role: bi('transform/opacity · 60fps · @layer/SCSS', 'Smooth Motion & Scalable Styles'),
        mentalModel: bi('`transform` და `opacity` პირდაპირ ვიდეობარათზე (GPU) სრულდება განლაგების გადათვლის გარეშე — ამიტომ მოძრაობს აბრეშუმივით რბილად.', 'Animating `transform` and `opacity` runs straight on the GPU compositor at 60fps.'),
        aiEra: { tradeoffs: list([['`@layer` და BEM იცავს დიდ პროექტს სტილების არევისგან.', '`@layer` and clean naming prevent style collisions.']]), watchOut: list([['`width`/`top` ანიმაცია იწვევს კადრების ჭედვას (Reflow)!', 'Animating `width`/`top` triggers expensive CPU reflows!']]), checkAi: list([['პატივი ეცი `prefers-reduced-motion` პარამეტრს.', 'Honor `prefers-reduced-motion` accessibility settings.']]) },
        lessons: ['css-transitions-animations.html', 'scss-basics.html', 'css-architecture.html'],
      },
    ],
    links: [['cascade', 'layout', 'cpu'], ['responsive', 'layout', 'down'], ['layout', 'composite', 'gpu']],
  },

  js: {
    id: 'js',
    parent: 'browser',
    layout: 'runtime',
    title: bi('JavaScript და Event Loop (დონე 2)', 'JavaScript & Event Loop (Level 2)'),
    subtitle: bi('ბრაუზერის შიგნით · როგორ ასწრებს ერთნაკადიანი JS ყველაფერს გაჭედვის გარეშე', 'Inside the Browser · Call Stack, Heap, Async Queues & Web Workers'),
    summary: bi('ცენტრში ბრუნავს Event Loop დისპეტჩერი. ნახე როგორ მუშაობს სინქრონული და ასინქრონული კოდი.', 'Watch the Event Loop coordinate Call Stack, Heap, Web APIs, Microtasks, and parallel Workers.'),
    camera: { pos: [0, 8.0, 19.2], at: [0, 1.5, 0] },
    ring: { rx: 4.9, rz: 3.5, y: 0.6 },
    metrics: [
      { id: 'stack', label: bi('Call Stack', 'Call Stack'), unit: '', color: 'cpu', base: 2, max: 16, warn: 10 },
      { id: 'micro', label: bi('Microtask რიგი', 'Microtasks'), unit: '', color: 'gpu', base: 0, max: 12, warn: 6 },
      { id: 'block', label: bi('ნაკადის დაყოვნება', 'Thread Block'), unit: 'მწმ', color: 'write', base: 4, max: 500, warn: 50 },
    ],
    nodes: [
      {
        id: 'stack', kind: 'stack', color: '#f9cc21', pos: [-4.0, 1.5, 1.4], radius: 0.84,
        title: bi('Call Stack (სამუშაო სტეკი)', 'Call Stack'), role: bi('მიმდინარე ბრძანება · ერთდროულად მხოლოდ 1', 'Current Task · Single Thread'),
        mentalModel: bi('JS ერთდროულად ერთ ბრძანებას ასრულებს სტეკში. თუ აქ მძიმე საქმე გაიჭედა, მთელი გვერდი შეშდება.', 'Executes one function at a time; heavy synchronous loops here freeze the tab.'),
        aiEra: { tradeoffs: list([['მოკლე, სწრაფი ფუნქციები ეკრანს ცოცხალს ტოვებს.', 'Short non-blocking functions keep UI responsive.']]), watchOut: list([['უსასრულო რეკურსია ან მძიმე ციკლი.', 'Unbounded loops or recursion.']]), checkAi: list([['შეამოწმე O(n²) ჩადგმული ციკლები.', 'Check for accidental O(n²) nested loops.']]) },
        lessons: ['javascript-basics.html', 'advanced-javascript.html', 'debugging-algorithms.html'],
      },
      {
        id: 'heap', kind: 'heap', color: '#dbe6f7', pos: [-4.8, 2.2, -2.4], radius: 0.76,
        title: bi('Heap (ობიექტები და მასივები)', 'Memory Heap'), role: bi('მონაცემები · map/filter · კლასები', 'Objects · Arrays · Classes'),
        mentalModel: bi('აქ ინახება სიები, მომხმარებლის მონაცემები და ობიექტები, ხოლო უსარგებლო ნარჩენებს Garbage Collector ასუფთავებს.', 'Holds objects and arrays in RAM while Garbage Collection reclaims unused items.'),
        aiEra: { tradeoffs: list([['`map`/`filter` ქმნის სუფთა ახალ სიას ძველის დაუზიანებლად.', 'Immutable array methods prevent side-effect bugs.']]), watchOut: list([['მეხსიერების გაჟონვა გაუწმენდავი ტაიმერებით.', 'Memory leaks from forgotten timers/listeners.']]), checkAi: list([['გამოიყენე `Map`/`Set` სწრაფი ძებნისთვის.', 'Use Map/Set for instant O(1) lookups.']]) },
        lessons: ['javascript-objects-arrays.html', 'array-methods.html', 'javascript-classes.html', 'modern-javascript.html'],
      },
      {
        id: 'loop', kind: 'loop', color: '#ff6f5e', pos: [0, 1.5, 0], radius: 0.92,
        title: bi('Event Loop (დისპეტჩერი)', 'Event Loop'), role: bi('რიგების მომწესრიგებელი', 'Async Coordinator'),
        mentalModel: bi('როცა სტეკი თავისუფლდება, Event Loop ჯერ VIP რიგს (Promises) ატარებს, შემდეგ ჩვეულებრივ ივენთებს და ახატვინებს კადრს.', 'Waits for the Stack to clear, drains Microtasks first, then runs the next event and frame repaint.'),
        aiEra: { tradeoffs: list([['ასინქრონულობა საშუალებას იძლევა ქსელის ლოდინისას გვერდი არ გაიყინოს.', 'Async non-blocking I/O keeps pages smooth while waiting on servers.']]), watchOut: list([['თანმიმდევრული `await` იქ, სადაც პარალელური `Promise.all` შეიძლება.', 'Sequential awaits causing unnecessary waterfalls.']]), checkAi: list([['გადაამოწმე `try/catch` ყველა ასინქრონულ მოთხოვნაზე.', 'Verify `try/catch` error handling on async flows.']]) },
        lessons: ['async-javascript.html'],
      },
      {
        id: 'webapis', kind: 'globe', color: '#42acd2', pos: [4.4, 1.6, 1.4], radius: 0.78,
        title: bi('Web APIs, DOM & Canvas', 'Web APIs, DOM & Canvas'), role: bi('ტაიმერი · fetch() · კლიკები · ხატვა', 'Browser Capabilities'),
        mentalModel: bi('ბრაუზერის დამხმარე ძრავები, რომლებიც ფონურად ითვლიან დროს, მოაქვთ მონაცემები სერვერიდან და ხატავენ DOM-სა და Canvas-ზე.', 'Browser threads handling network `fetch`, timers, click events, DOM updates, and 2D/3D Canvas.'),
        aiEra: { tradeoffs: list([['`requestAnimationFrame` სინქრონდება ეკრანის 60Hz განახლებასთან.', '`requestAnimationFrame` locks animations to display refresh.']]), watchOut: list([['`innerHTML`-ში უცხო ტექსტის ჩასმა (XSS საფრთხე).', 'Raw `innerHTML` injection risks XSS.']]), checkAi: list([['ტექსტისთვის გამოიყენე უსაფრთხო `textContent`.', 'Prefer `textContent` for user strings.']]) },
        lessons: ['dom-manipulation.html', 'event-handling.html', 'fetch-api.html', 'canvas-basics.html', 'web-storage.html'],
      },
      {
        id: 'workers', kind: 'cpu', color: '#58eec6', pos: [1.8, 2.5, -3.2], radius: 0.74,
        title: bi('Web Workers (პარალელური ნაკადი)', 'Web Workers'), role: bi('მძიმე გამოთვლა ფონურ ბირთვზე', 'Background CPU Thread'),
        mentalModel: bi('დამატებითი დამხმარე ნაკადი პროცესორის სხვა ბირთვზე, რომ მძიმე გამოთვლამ ეკრანი არ გააჩეროს.', 'Runs heavy math on a separate CPU core so the main UI thread never stutters.'),
        aiEra: { tradeoffs: list([['ინარჩუნებს 60fps სირბილეს დიდი ფაილების დამუშავებისას.', 'Keeps UI at 60fps during heavy file processing.']]), watchOut: list([['Worker-ს პირდაპირ DOM-თან წვდომა არ აქვს.', 'Workers communicate via messages, not direct DOM edits.']]), checkAi: list([['ჩართე ქვემოთ „Web Worker“ ექსპერიმენტი!', 'Try the Web Worker offload toggle below!']]) },
        lessons: ['performance-optimization.html'],
      },
    ],
    links: [['stack', 'heap', 'ram'], ['stack', 'webapis', 'up'], ['webapis', 'loop', 'down'], ['loop', 'stack', 'cpu'], ['stack', 'workers', 'live'], ['workers', 'loop', 'read']],
  },

  webapp: {
    id: 'webapp',
    parent: 'browser',
    layout: 'orbital',
    title: bi('თანამედროვე ვებ-აპები: React, TS & Next.js (დონე 2)', 'Modern Web Apps: React, TS & Next.js (Level 2)'),
    subtitle: bi('ბრაუზერის შიგნით · კომპონენტური არქიტექტურა, სტატიკური ტიპები და სერვერული რენდერი', 'Inside the Browser · Components, TypeScript Contracts, Caching & SSR/RSC'),
    summary: bi('აქ ერთიანდება თანამედროვე ფრონტენდ-ინჟინერია: TypeScript-ის ფარი, Vite ბილდერი, React კომპონენტები, TanStack Query ქეში და Next.js.', 'How modern production web apps scale using TypeScript contracts, Vite, React 19 components, TanStack Query, and Next.js.'),
    camera: { pos: [0, 8.0, 19.6], at: [0, 1.5, 0] },
    ring: { rx: 5.0, rz: 3.5, y: 0.6 },
    metrics: [
      { id: 'renders', label: bi('კომპონენტების განახლება', 'Re-renders'), unit: '', color: 'gpu', base: 3, max: 60, warn: 18 },
      { id: 'qcache', label: bi('ქეშის მოხვედრა', 'Cache Hit'), unit: '%', color: 'read', base: 88, max: 100, warnBelow: 40 },
      { id: 'caught', label: bi('ტიპებით დაცვა (TS)', 'Type Safety'), unit: '%', color: 'cpu', base: 98, max: 100, warnBelow: 60 },
    ],
    nodes: [
      {
        id: 'ts-vite', kind: 'shield', color: '#3fdc7f', pos: [-4.8, 1.6, 1.6], radius: 0.82,
        title: bi('TypeScript & Vite კონვეიერი', 'TypeScript & Vite Tooling'), role: bi('ტიპების ფარი · HMR · Zod საზღვარი', 'Static Contracts & Fast Bundler'),
        mentalModel: bi('TypeScript წინასწარ იჭერს შეცდომებს კოდის გაშვებამდე, Vite კი წამის მეასედში აახლებს აპს და კრავს Production ფაილებს.', 'TypeScript catches bugs before runtime while Vite delivers instant HMR and optimized bundles.'),
        aiEra: { tradeoffs: list([['ტიპები საუკეთესო დამცავი ბადეა AI-სთან მუშაობისას.', 'Strict types act as automated guardrails for AI code.']]), watchOut: list([['`any`-ს გამოყენება ფარს თიშავს.', '`any` disables type checking.']]), checkAi: list([['API საზღვარზე შეამოწმე JSON (Zod).', 'Validate external JSON at runtime boundaries.']]) },
        lessons: ['terminal-npm-vite.html', 'typescript-basics.html', 'typescript-interfaces-unions.html', 'typescript-generics-async.html', 'typescript-dom-migration.html'],
      },
      {
        id: 'components', kind: 'atom', color: '#c58bff', pos: [0, 1.7, 0], radius: 0.92,
        title: bi('React კომპონენტები, State & Fiber', 'React Components, State & Fiber'), role: bi('UI = f(state) · Hooks · Context', 'Declarative UI & Reconciliation'),
        mentalModel: bi('ინტერფეისი იყოფა მრავალჯერად კომპონენტებად. როცა მონაცემი (State) იცვლება, React ავტომატურად პოულობს და ანახლებს მხოლოდ შეცვლილ ნაწილს.', 'UI is a pure function of State; React diffs component trees and updates only what changed.'),
        aiEra: { tradeoffs: list([['კომპოზიცია ამარტივებს დიდ აპებს.', 'Component composition keeps large UIs modular.']]), watchOut: list([['ზედმეტი `useEffect` და არასტაბილური Context (Re-render შტორმი).', 'Unmemoized Context values triggering re-render storms.']]), checkAi: list([['შეამოწმე სტაბილური `key` სიებში.', 'Ensure stable unique `key` props in lists.']]) },
        lessons: ['react-introduction.html', 'react-components.html', 'react-props-state.html', 'react-events.html', 'react-lists.html', 'react-forms.html', 'react-hooks.html', 'react-context.html', 'react-hooks-usecontext.html', 'react-typescript.html', 'react-styling.html', 'tailwind-css.html'],
      },
      {
        id: 'router-query', kind: 'cache', color: '#58eec6', pos: [4.8, 1.6, 1.6], radius: 0.80,
        title: bi('React Router & TanStack Query', 'Router & Server State Cache'), role: bi('URL ნავიგაცია · სერვერის ქეში', 'SPA Routing & Smart Fetching'),
        mentalModel: bi('React Router ცვლის გვერდებს გადატვირთვის გარეშე, TanStack Query კი ინახავს სერვერიდან მოსულ მონაცემს სწრაფ ქეშში.', 'Client-side URL routing paired with smart background caching for API data.'),
        aiEra: { tradeoffs: list([['მყისიერი გადასვლა უკვე ნანახ გვერდებზე.', 'Instant back/forward navigation from cache.']]), watchOut: list([['ხელით `useEffect + fetch`-ით race condition-ების შექმნა.', 'Manual fetch effects causing race conditions.']]), checkAi: list([['ფილტრები შეინახე URL-ში.', 'Keep shareable filters in URL search params.']]) },
        lessons: ['react-router.html', 'react-data-fetching.html'],
      },
      {
        id: 'ssr-fullstack', kind: 'edge', color: '#42acd2', pos: [0, 2.5, -3.4], radius: 0.80,
        title: bi('Next.js (SSR / RSC) & Supabase', 'Next.js Rendering & Full-Stack'), role: bi('სერვერული HTML · Auth · PostgreSQL', 'SSR/RSC & Database Integration'),
        mentalModel: bi('Next.js-ს შეუძლია გვერდი სერვერზევე მოამზადოს სწრაფი პირველი გახსნისა და SEO-სთვის, Supabase კი უზრუნველყოფს მომხმარებლების ავტორიზაციასა და ბაზას.', 'Combines server-rendered HTML/RSC for fast initial loads with full-stack auth and PostgreSQL.'),
        aiEra: { tradeoffs: list([['RSC ამცირებს ბრაუზერში ჩასატვირთ JS კოდს.', 'Server Components ship far less JS to phones.']]), watchOut: list([['`"use client"`-ის მთელ აპზე დადება და დაუცველი RLS.', 'Root-level `"use client"` or missing database RLS policies.']]), checkAi: list([['შეამოწმე სერვერი/კლიენტის საზღვარი.', 'Keep secrets strictly on the server side.']]) },
        lessons: ['nextjs-rendering-overview.html', 'react-supabase-auth.html'],
      },
    ],
    links: [['ts-vite', 'components', 'write'], ['components', 'router-query', 'cpu'], ['router-query', 'ssr-fullstack', 'up'], ['ssr-fullstack', 'components', 'down']],
  },
};

export const WORLD_LIST = Object.values(WORLDS);
export const REALM_IDS = WORLD_LIST.filter(w => w.id !== 'macro').map(w => w.id);

// Lookup maps built from academy-index.json (supplementary deep-dive library)
export const LESSONS_BY_FILE = new Map(academy.lessons.map(l => [l.h, l]));
export const PROJECTS_BY_FILE = new Map(academy.projects.map(p => [p.h, p]));
export const SECTIONS_BY_LESSON = new Map();
for (const s of academy.sections) {
  const lesson = academy.lessons[s.li];
  if (!lesson) continue;
  let arr = SECTIONS_BY_LESSON.get(lesson.h);
  if (!arr) SECTIONS_BY_LESSON.set(lesson.h, arr = []);
  arr.push(s);
}
export const TUTORS_BY_LESSON = academy.tutors ?? {};
export const VIDEOS_BY_LESSON = academy.videos ?? {};
export const ACADEMY_STATS = academy.stats;
export const ACADEMY_INDEX = academy;

export function getWorld(id) {
  return WORLDS[id] ?? WORLDS.macro;
}

// Returns full ancestor chain from root ('macro') down to worldId: [macro, browser, js]
export function worldChain(worldId) {
  const chain = [];
  let cur = WORLDS[worldId];
  while (cur && chain.length < 8) {
    chain.unshift(cur);
    cur = cur.parent ? WORLDS[cur.parent] : null;
  }
  return chain.length ? chain : [WORLDS.macro];
}

export function findNode(worldId, nodeId) {
  return getWorld(worldId).nodes.find(n => n.id === nodeId) ?? null;
}

// Prefer deepest world (Level 2 > Level 1) when jumping straight to a supplementary lesson
export function locateLesson(file) {
  const depthOf = wid => worldChain(wid).length;
  let best = null;
  for (const wid of REALM_IDS) {
    const w = WORLDS[wid];
    for (const n of w.nodes) {
      if (n.lessons?.includes(file)) {
        const d = depthOf(wid);
        if (!best || d > best.d) best = { worldId: wid, nodeId: n.id, d };
      }
    }
  }
  return best ? { worldId: best.worldId, nodeId: best.nodeId } : { worldId: 'macro', nodeId: 'hardware' };
}

export function locateProject(file) {
  return { worldId: 'code', nodeId: 'projects-hub', file };
}
