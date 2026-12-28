// Complete bilingual (Georgian + English) narrative, missions, NPC dialogues, puzzle UI texts,
// and 6 Collectible Cosmic Codex Artifacts for World 1 MVP: Network Orbital Sector ("The Lost Packet").

export const UI_TEXT = {
  ka: {
    gameTitle: 'PC PULSE: DIGITAL WORLDS',
    sectorName: 'სექტორი 01 · Network Orbital City',
    missionTag: 'აქტიური მისია',
    allDoneTitle: 'სექტორი აღდგენილია! ყველა მისია შესრულდა',
    allDoneSub: 'ორბიტალური ქალაქი სრულად განათდა. შეგიძლია თავისუფლად გამოიკვლიო კოსმოსი, მოძებნო დარჩენილი არტეფაქტები ან გამოსცადო CPU Dyson Core ვარპ-კარიბჭე.',
    camLabel: 'კამერა (V)',
    camModes: {
      chase: '3rd-Person',
      tactical: 'ტაქტიკური 3/4',
      overview: 'ვარსკვლავური რუკა',
    },
    fuel: 'Jetpack პლაზმა',
    codexBtn: 'კოდექსი',
    resetBtn: 'თავიდან',
    telemetrySim: 'სიმულაციის რეჟიმი',
    telemetryLive: 'PC Pulse ცოცხალი სინქრონი',
    interactKey: 'დააჭირე [E]',
    controlsHint: 'WASD მოძრაობა · Shift სპრინტი · Space ნახტომი / Jetpack ფრენა · მაუსი / ორმაგი კლიკი მიმოხედვა · E ინტერაქცია · V კამერა · J კოდექსი',
    rescuedToast: 'სკაფანდრის ავტოპილოტმა უსაფრთხო პლატფორმაზე დაგაბრუნა!',
    artifactFound: 'ახალი ციფრული არტეფაქტი აღმოჩენილია!',
    missionComplete: 'მისია შესრულდა!',
    bridgeUnlocked: 'სინათლის მონაცემთა ხიდი გააქტიურდა!',
    close: 'დახურვა',
    next: 'შემდეგი →',
    openConsole: 'ჰოლო-კონსოლის გახსნა',
    codexTitle: 'მკვლევარის ციფრული კოდექსი',
    codexSub: 'სამყაროში აღმოჩენილი ტექნოლოგიური არტეფაქტები და ცოდნის ბარათები',
    codexLocked: 'ჯერ არ არის ნაპოვნი — გამოიკვლიე ორბიტალური პლატფორმები',
    portalToast: 'ვარპ-კარიბჭე მზადაა! შემდეგი სამყარო: World 2 — CPU Dyson Core (მალე)',
    puzzles: {
      switchTitle: 'Switch Ring Plaza · L2 ლოკალური ქსელის კონსოლი',
      switchDesc: 'Origin Habitat-ს უკვე აქვს მისამართი 192.168.1.10. მეორე დოკ-ტერმინალზეც იგივე IP წერია, რის გამოც პაკეტები ერთმანეთს ეჯახება! მიანიჭე მეორე ტერმინალს თავისუფალი IP იმავე ქსელში (192.168.1.x):',
      switchOrigin: 'პორტი 1 — Origin Habitat:',
      switchGateway: 'კარიბჭე (Router Spire):',
      switchTarget: 'პორტი 2 — Aux Dock ტერმინალი:',
      switchStatusOk: '✓ კონფლიქტი მოიხსნა! ორივე მოწყობილობას უნიკალური IP აქვს 192.168.1.0/24 ქსელში. სინათლის ხიდი Router Spire-ისკენ ჩაირთო!',
      switchErrOrigin: '✕ შეჯახება! 192.168.1.10 უკვე ეკუთვნის Origin Habitat-ს.',
      switchErrGw: '✕ შეჯახება! 192.168.1.1 დაკავებულია როუტერის მიერ.',
      switchErrSub: '✕ არასწორი ქვესელის (Subnet) მისამართი! 10.0.0.x ვერ ხედავს 192.168.1.x ლოკალურ ქსელს.',

      routerTitle: 'Router Spire · კარიბჭის (Default Gateway) კონსოლი',
      routerDesc: 'ლოკალური ქსელიდან (LAN) გარე კოსმოსში გასასვლელად საჭიროა როუტერის რეაქტორის ჩართვა და სწორი Default Gateway მისამართის გაწერა:',
      routerPowerBtnOn: '⚡ როუტერის რეაქტორი ჩართულია',
      routerPowerBtnOff: 'ჩართე როუტერის რეაქტორი',
      routerGwLabel: 'აირჩიე Default Gateway მისამართი:',
      routerStatusOk: '✓ კარიბჭე (192.168.1.1) აქტიურია! გაიხსნა სინათლის ხიდი DNS ვარსკვლავური ობსერვატორიისკენ!',
      routerStatusWait: 'ჯერ ჩართე რეაქტორი და მიუთითე როუტერის ლოკალური მისამართი (192.168.1.1).',

      dnsTitle: 'DNS ვარსკვლავური ობსერვატორია · დომენის რეზოლუცია',
      dnsDesc: 'პაკეტი ეძებს მისამართს "core.pulse.space", მაგრამ როუტერებს მხოლოდ რიცხვითი IP ესმით. მიაბრუნე ლაზერული ტელესკოპი Server Sanctum-ისკენ, ამოიკითხე მისი IP და ჩაწერე DNS A-ჩანაწერში:',
      dnsAimLabel: '1. დაუმიზნე ობსერვატორიის ტელესკოპი:',
      dnsTargets: {
        void: 'ბნელი ნისლეული (სიგნალი: 0.0.0.0)',
        relay: 'შუალედური რელე (სიგნალი: 172.16.0.9)',
        sanctum: 'Server Sanctum ვარსკვლავი (სიგნალი: 104.21.44.12)',
      },
      dnsRecordLabel: '2. აირჩიე DNS A-ჩანაწერი core.pulse.space-ისთვის:',
      dnsStatusOk: '✓ DNS ჩანაწერი აღდგა: core.pulse.space → 104.21.44.12! გაიხსნა ხიდი Transit Relay Belt-ისკენ!',
      dnsStatusErr: 'ტელესკოპი უნდა უყურებდეს Server Sanctum-ს და A-ჩანაწერი უნდა უთითებდეს 104.21.44.12-ს.',

      relayTitle: 'Transit Relay Belt · მარშრუტიზაცია და TTL თავსატეხი',
      relayDesc: 'პაკეტის სიცოცხლის ხანგრძლივობაა TTL = 4 ჰოპი. ახლა Alpha და Beta რელეები პაკეტს ერთმანეთს უბრუნებენ (Routing Loop), სანამ TTL = 0 გახდება! გაითვალისწინე: Beta → Sanctum პირდაპირი ლაზერი მეტეორმა დააზიანა. ააწყვე უმარყუჟო მარშრუტი:',
      relayHop1: 'Router (192.168.1.1) → პირველი ჰოპი:',
      relayHop2: 'Relay Alpha → შემდეგი ჰოპი:',
      relayHop3: 'Relay Beta → შემდეგი ჰოპი:',
      relayHop4: 'Relay Gamma → საბოლოო ჰოპი:',
      relayPathLabel: 'სიმულატორის ტრასირება:',
      relayStatusOk: ttl => `✓ მარშრუტი აღდგა! პაკეტმა გაიარა ჰოპები მარყუჟის გარეშე (დარჩენილი TTL = ${ttl}). გაიხსნა მთავარი ხიდი Server Sanctum-ისკენ!`,
      relayStatusLoop: '✕ Routing Loop! პაკეტი წრეზე ტრიალებს, სანამ TTL = 0 გახდება და იღუპება.',
      relayStatusBroken: '✕ გაწყვეტილი კავშირი! Beta → Sanctum პირდაპირი სხივი დაზიანებულია — გამოიყენე Relay Gamma.',

      sanctumTitle: 'Server Sanctum (104.21.44.12) · TCP 3-Way Handshake',
      sanctumDesc: 'მარშრუტი სუფთაა! სანამ სრული მონაცემთა ნაკადი წამოვა, კლიენტმა და სერვერმა სამნაბიჯიანი TCP მისალმება უნდა შეასრულონ:',
      tcpSteps: [
        ['1. გაგზავნე SYN (სინქრონიზაციის მოთხოვნა)', 'კლიენტი ეკითხება სერვერს: „მზად ხარ კავშირისთვის?“'],
        ['2. მიიღე SYN-ACK (სერვერის დასტური)', 'სერვერი პასუხობს: „გავიგე და მეც მზად ვარ!“'],
        ['3. გაგზავნე ACK (კავშირის გახსნა!)', 'კლიენტი ადასტურებს — საიმედო არხი გახსნილია!'],
      ],
      sanctumDone: '★ TCP კავშირი დამყარდა! მთელი Network Orbital Sector განათდა!',
    },
  },
  en: {
    gameTitle: 'PC PULSE: DIGITAL WORLDS',
    sectorName: 'Sector 01 · Network Orbital City',
    missionTag: 'ACTIVE MISSION',
    allDoneTitle: 'Sector Restored! All Missions Complete',
    allDoneSub: 'The orbital city is fully powered. Explore freely, hunt remaining Codex Artifacts with your Jetpack, or visit the CPU Dyson Core Warp Gate.',
    camLabel: 'Camera (V)',
    camModes: {
      chase: '3rd-Person',
      tactical: 'Tactical 3/4',
      overview: 'Star-Map',
    },
    fuel: 'Jetpack Plasma',
    codexBtn: 'Codex',
    resetBtn: 'Reset',
    telemetrySim: 'Simulation Mode',
    telemetryLive: 'PC Pulse Live Sync',
    interactKey: 'Press [E]',
    controlsHint: 'WASD Move · Shift Sprint · Space Jump / Hold for Jetpack · Mouse / Double-Click Look · E Interact · V Camera · J Codex',
    rescuedToast: 'Suit autopilot returned you safely to the last orbital deck!',
    artifactFound: 'New Digital Codex Artifact Discovered!',
    missionComplete: 'Mission Complete!',
    bridgeUnlocked: 'Hard-Light Data Bridge Ignited!',
    close: 'Close',
    next: 'Next →',
    openConsole: 'Open Holo-Console',
    codexTitle: 'Explorer Digital Codex',
    codexSub: 'Technological artifacts and knowledge cards recovered in space',
    codexLocked: 'Undiscovered — explore the orbital platforms to find this shard',
    portalToast: 'Warp Gate Online! Next Destination: World 2 — CPU Dyson Core (Coming Next)',
    puzzles: {
      switchTitle: 'Switch Ring Plaza · L2 Local Network Console',
      switchDesc: 'Origin Habitat already owns 192.168.1.10. Auxiliary Dock Terminal is configured with the exact same IP, causing packet collisions! Assign a unique IP on the 192.168.1.x subnet:',
      switchOrigin: 'Port 1 — Origin Habitat:',
      switchGateway: 'Gateway (Router Spire):',
      switchTarget: 'Port 2 — Aux Dock Terminal:',
      switchStatusOk: '✓ IP Conflict resolved! Both hosts have unique addresses on 192.168.1.0/24. Hard-Light Bridge to Router Spire ignited!',
      switchErrOrigin: '✕ Collision! 192.168.1.10 already belongs to Origin Habitat.',
      switchErrGw: '✕ Collision! 192.168.1.1 is reserved for the Router Gateway.',
      switchErrSub: '✕ Wrong Subnet! 10.0.0.x cannot talk directly on the 192.168.1.x LAN.',

      routerTitle: 'Router Spire · Default Gateway Console',
      routerDesc: 'To send packets beyond the local LAN into deep space, power on the Router Spire reactor and assign the Default Gateway address:',
      routerPowerBtnOn: '⚡ Router Reactor Online',
      routerPowerBtnOff: 'Ignite Router Reactor',
      routerGwLabel: 'Select LAN Default Gateway IP:',
      routerStatusOk: '✓ Default Gateway (192.168.1.1) active! Hard-Light Bridge to DNS Stellar Observatory ignited!',
      routerStatusWait: 'Power on the reactor and select the Router’s LAN IP (192.168.1.1).',

      dnsTitle: 'DNS Stellar Observatory · Domain Resolution',
      dnsDesc: 'Packets are trying to reach "core.pulse.space", yet routers only forward to numeric IP addresses. Aim the laser telescope at Server Sanctum to scan its IP and commit the DNS A-Record:',
      dnsAimLabel: '1. Aim Observatory Laser Dish:',
      dnsTargets: {
        void: 'Dark Nebula Void (Signal: 0.0.0.0)',
        relay: 'Transit Relay Beacon (Signal: 172.16.0.9)',
        sanctum: 'Server Sanctum Star (Signal: 104.21.44.12)',
      },
      dnsRecordLabel: '2. Commit DNS A-Record for core.pulse.space:',
      dnsStatusOk: '✓ DNS Resolved: core.pulse.space → 104.21.44.12! Hard-Light Bridge to Transit Relay Belt ignited!',
      dnsStatusErr: 'Aim the dish at Server Sanctum and bind core.pulse.space to 104.21.44.12.',

      relayTitle: 'Transit Relay Belt · Routing Table & TTL Puzzle',
      relayDesc: 'Each packet launches with TTL = 4 hops. Right now Relay Alpha and Relay Beta bounce packets back and forth (Routing Loop) until TTL = 0! Note: Beta → Sanctum direct laser was severed by debris. Build a loop-free route:',
      relayHop1: 'Router (192.168.1.1) → First Hop:',
      relayHop2: 'Relay Alpha → Next Hop:',
      relayHop3: 'Relay Beta → Next Hop:',
      relayHop4: 'Relay Gamma → Final Hop:',
      relayPathLabel: 'Live Simulator Trace:',
      relayStatusOk: ttl => `✓ Route Restored! Packet arrived loop-free (Remaining TTL = ${ttl}). Bridge to Server Sanctum ignited!`,
      relayStatusLoop: '✕ Routing Loop! Packets bounce in circles until TTL hits 0 and expire.',
      relayStatusBroken: '✕ Severed Link! Beta → Sanctum direct beam is broken — route via Relay Gamma.',

      sanctumTitle: 'Server Sanctum (104.21.44.12) · TCP 3-Way Handshake',
      sanctumDesc: 'The route across space is clear! Complete the 3-step TCP Handshake between Client and Server to restore full sector data flow:',
      tcpSteps: [
        ['1. Transmit SYN (Synchronize)', 'Client asks Server: "Are you ready to open a session?"'],
        ['2. Receive SYN-ACK (Acknowledge)', 'Server replies: "Loud and clear — ready on my end!"'],
        ['3. Transmit ACK (Establish Link!)', 'Client confirms — reliable data stream established!'],
      ],
      sanctumDone: '★ TCP Session Established! The entire Network Orbital Sector is alive!',
    },
  },
};

export const NPCS = {
  aria: {
    id: 'aria',
    color: '#4be8ff',
    name: { ka: 'ARIA-7 · სისტემის არქიტექტორი', en: 'ARIA-7 · System Architect Droid' },
    pages: {
      ka: [
        'მიხარია შენი გამოღვიძება, კიბერ-ასტრონავტო! Network Orbital Sector-ში კავშირი გაწყდა — ჩვენი სადგურიდან გაგზავნილი მონაცემთა პაკეტები Server Sanctum-მდე ვეღარ აღწევს.',
        'პირველი პრობლემა იქვე, Switch Ring Plaza-ზეა: ორი ტერმინალი ერთსა და იმავე IP მისამართს (192.168.1.10) იჩემებს და პაკეტები ერთმანეთს ეჯახება. გადადი ხიდზე და გაასწორე კონსოლი!',
      ],
      en: [
        'Glad your suit booted up, Cyber-Astronaut! Network Orbital Sector has gone dark — data packets leaving our habitat vanish before reaching Server Sanctum.',
        'The first fault is right ahead on Switch Ring Plaza: two terminals claim the exact same IP address (192.168.1.10), colliding every packet. Cross the bridge and fix the Switch Holo-Console!',
      ],
    },
  },
  hop: {
    id: 'hop',
    color: '#ffb84d',
    name: { ka: 'კაპიტანი HOP · როუტერის მცველი', en: 'CAPT. HOP · Router Spire Guardian' },
    pages: {
      ka: [
        'კარგი ნამუშევარია Switch-ზე! ლოკალური ქსელი დაწყნარდა, მაგრამ ჩემი Router Spire-ის გარეშე ერთი პაკეტიც ვერ გავა ღია კოსმოსში.',
        'ჯერ ჩემს გვერდით Gateway კონსოლზე ჩართე რეაქტორი (192.168.1.1). მერე მარცხენა ხიდით გადადი DNS ობსერვატორიაში, რათა გავიგოთ "core.pulse.space"-ის ნამდვილი IP, და ბოლოს Transit Relay Belt-ზე მარყუჟი გაასწორე!',
      ],
      en: [
        'Sharp work on that Switch! Your local LAN is clean now, but without my Router Spire not a single packet leaves for deep space.',
        'First bring my Default Gateway console (192.168.1.1) online right beside me. Then head left to the DNS Observatory to resolve "core.pulse.space", and clear the TTL loop out on the Transit Relay Belt!',
      ],
    },
  },
  echo: {
    id: 'echo',
    color: '#c68bff',
    name: { ka: 'ECHO · Server Sanctum-ის ბირთვი', en: 'ECHO · Server Sanctum Core AI' },
    pages: {
      ka: [
        'პირველი პაკეტის სხივი უკვე მოვიდა ჩემამდე! შენ აღადგინე IP უნიკალურობა, კარიბჭე, DNS რეზოლუცია და შუალედური ჰოპების მარშრუტი.',
        'დარჩა მხოლოდ ბოლო ნაბიჯი: გახსენი Server Sanctum-ის მთავარი კონსოლი და შეასრულე სამნაბიჯიანი TCP Handshake (SYN → SYN-ACK → ACK), რომ მთელი სექტორი სრული სიმძლავრით აინთოს!',
      ],
      en: [
        'The first packet beam just reached my receivers! You restored unique IPs, the Default Gateway, DNS resolution, and a loop-free transit route.',
        'Only one final ritual remains: open the Sanctum Core Console and complete the 3-way TCP Handshake (SYN → SYN-ACK → ACK) to reignite the entire orbital city!',
      ],
    },
  },
};

export const MISSIONS = [
  {
    id: 'm1_lan_ip',
    xp: 120,
    waypoint: 'console_switch',
    title: {
      ka: '1. კოლიზია დოკში (IP კონფლიქტი)',
      en: '1. Dock Collision (IP Address Conflict)',
    },
    objective: {
      ka: 'ესაუბრე ARIA-7-ს ან გადადი Switch Ring Plaza-ზე და გაასწორე დუბლირებული IP მისამართი (192.168.1.10).',
      en: 'Cross to Switch Ring Plaza and resolve the duplicate 192.168.1.10 IP conflict on the Switch Console.',
    },
    check: ({ diag }) => diag.lanOk,
  },
  {
    id: 'm2_gateway',
    xp: 120,
    waypoint: 'console_router',
    title: {
      ka: '2. კოსმოსური კარიბჭე (Default Gateway)',
      en: '2. Gateway to Space (Default Gateway)',
    },
    objective: {
      ka: 'გადადი ახლად ანთებულ სინათლის ხიდზე Router Spire-ში, ჩართე რეაქტორი და გაწერე კარიბჭე 192.168.1.1.',
      en: 'Cross the Hard-Light Bridge to Router Spire, power on the reactor, and set Default Gateway 192.168.1.1.',
    },
    check: ({ diag }) => diag.gatewayOk,
  },
  {
    id: 'm3_dns',
    xp: 150,
    waypoint: 'console_dns',
    title: {
      ka: '3. უსახელო ვარსკვლავი (DNS ობსერვატორია)',
      en: '3. The Nameless Star (DNS Observatory)',
    },
    objective: {
      ka: 'მარცხენა ხიდით გადადი DNS ობსერვატორიაში, დაუმიზნე ტელესკოპი Server Sanctum-ს და დააკავშირე core.pulse.space → 104.21.44.12.',
      en: 'Take the west bridge to DNS Observatory, aim the telescope at Server Sanctum, and bind core.pulse.space → 104.21.44.12.',
    },
    check: ({ diag }) => diag.dnsOk,
  },
  {
    id: 'm4_routing_ttl',
    xp: 180,
    waypoint: 'console_relay',
    title: {
      ka: '4. დაკარგული პაკეტი (Routing Loop & TTL)',
      en: '4. The Lost Packet (Routing Loop & TTL)',
    },
    objective: {
      ka: 'გადადი Transit Relay Belt-ზე და მოხსენი Alpha ⇄ Beta მარყუჟი, რათა პაკეტმა Gamma რელეს გავლით მიაღწიოს სერვერს სანამ TTL ამოიწურება.',
      en: 'Reach Transit Relay Belt and break the Alpha ⇄ Beta routing loop so packets route via Relay Gamma before TTL hits 0.',
    },
    check: ({ diag }) => diag.routeOk,
  },
  {
    id: 'm5_tcp_sanctum',
    xp: 220,
    waypoint: 'console_sanctum',
    title: {
      ka: '5. სინათლის აღდგენა (TCP Handshake)',
      en: '5. Reigniting the Sector (TCP Handshake)',
    },
    objective: {
      ka: 'გადადი Server Sanctum-ზე და შეასრულე სამნაბიჯიანი TCP კავშირი (SYN → SYN-ACK → ACK).',
      en: 'Cross the final bridge to Server Sanctum and complete the 3-way TCP Handshake (SYN → SYN-ACK → ACK).',
    },
    check: ({ diag }) => diag.connected,
  },
];

export const ARTIFACTS = [
  {
    id: 'art_packet',
    xp: 50,
    pos: [4.6, 1.1, -3.2],
    title: { ka: 'მონაცემთა პაკეტი (Packet)', en: 'Data Packet' },
    body: {
      ka: 'ინტერნეტში დიდი ფაილი ან ვიდეო ერთიანად არ მიფრინავს — ის იჭრება ათასობით პატარა „პაკეტად“. თითოეულს აწერია გამგზავნის IP, მიმღების IP და რიგითი ნომერი.',
      en: 'Files and videos never travel across a network in one giant lump — they are sliced into thousands of small Packets, each carrying sender IP, destination IP, and sequence numbers.',
    },
  },
  {
    id: 'art_ip',
    xp: 50,
    pos: [-5.4, 1.5, -18.5],
    title: { ka: 'IP მისამართი და Subnet', en: 'IP Address & Subnet' },
    body: {
      ka: 'IP მისამართი კომპიუტერის კოსმოსური კოორდინატია. ერთსა და იმავე ლოკალურ ქსელში (მაგ. 192.168.1.0/24) ორ მოწყობილობას ერთნაირი IP ვერ ექნება, თორემ Switch ვერ გაარჩევს, ვის მიუტანოს პაკეტი.',
      en: 'An IP address is a device’s network coordinate. Two devices on the same subnet (like 192.168.1.0/24) cannot share the same IP, or collisions occur.',
    },
  },
  {
    id: 'art_router',
    xp: 60,
    pos: [5.8, 2.5, -36.5],
    title: { ka: 'Switch და Router — რა განსხვავებაა?', en: 'Switch vs Router' },
    body: {
      ka: 'Switch აკავშირებს მოწყობილობებს ერთი ოთახის/სადგურის შიგნით (LAN), ხოლო Router არის კარიბჭე (Default Gateway), რომელიც სხვადასხვა ქსელებსა და გარე ინტერნეტს აერთებს.',
      en: 'A Switch connects devices inside one local network (LAN), whereas a Router serves as the Default Gateway connecting separate networks across the internet.',
    },
  },
  {
    id: 'art_dns',
    xp: 60,
    pos: [-25.5, 3.7, -45.2],
    title: { ka: 'DNS — კოსმოსის მისამართების წიგნი', en: 'DNS — Phonebook of the Cosmos' },
    body: {
      ka: 'ადამიანებს ახსოვთ სახელები (core.pulse.space ან google.com), როუტერებს კი მხოლოდ IP რიცხვები ესმით. DNS სერვერი სახელს წამის მეასედში თარგმნის IP მისამართად (A-ჩანაწერი).',
      en: 'Humans remember names (core.pulse.space), while routers only route numeric IPs. DNS translates domain names into IP addresses in milliseconds.',
    },
  },
  {
    id: 'art_ttl',
    xp: 70,
    pos: [4.2, 3.9, -59.5],
    title: { ka: 'TTL (Time To Live) და მარყუჟები', en: 'TTL (Time To Live) & Loops' },
    body: {
      ka: 'ყოველ როუტერზე (ჰოპზე) გავლისას პაკეტის TTL მრიცხველს 1 აკლდება. თუ ქსელში შეცდომით მარყუჟია, TTL განულდება და პაკეტი გაქრება, რათა ქსელი სამუდამოდ არ გაიჭედოს.',
      en: 'Every router hop decrements a packet’s TTL counter by 1. If a routing loop occurs, TTL hits 0 and drops the packet safely instead of clogging the network forever.',
    },
  },
  {
    id: 'art_secret_tcp',
    xp: 120,
    pos: [20.5, -0.4, -54.0],
    title: { ka: '★ საიდუმლო არტეფაქტი: TCP სამმაგი მისალმება', en: '★ Secret Vault Artifact: TCP 3-Way Handshake' },
    body: {
      ka: 'Jetpack-ით საიდუმლო პლატფორმა იპოვე! TCP პროტოკოლი მონაცემების გაგზავნამდე ამოწმებს კავშირს: SYN → SYN-ACK → ACK. თუ რომელიმე პაკეტი გზაში დაიკარგა, TCP მას თავიდან აგზავნის!',
      en: 'Secret Jetpack Vault discovered! Before streaming data, TCP guarantees reliability with SYN → SYN-ACK → ACK and automatically retransmits any lost packet.',
    },
  },
];
