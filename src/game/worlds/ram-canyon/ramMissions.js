// Bilingual (Georgian + English) narrative, single-screen modal briefing, 4 District 03 missions,
// interactive DRAM / Heap / Garbage Collector consoles, and 5 Collectible RAM Codex Artifacts for:
// District 03 — DDR5 RAM Monolith Canyon ("Memory Valley · ოპერატიული მეხსიერების სამყარო").

export const RAM_UI_TEXT = {
  ka: {
    sectorName: 'უბანი 03 · ოპერატიული მეხსიერების კანიონი (DDR5 Memory Valley)',
    dist3Pill: '03 · RAM',
    enterRamBtn: '⚡ გადასვლა უბანი 03: DDR5 Memory Valley →',
    warpedRamToast: 'გადახვედი უბანში 03: DDR5 RAM Monolith Canyon!',
    allDoneTitle: 'DDR5-6400 კანიონი სინქრონშია! Memory Leak აღმოფხვრილია',
    allDoneSub: 'Dual-Channel 128-ბიტიანი სალტე 102.4 GB/წმ-ით მუშაობს, დაკარგული მისამართები აღდგენილია, RAM-ის დატვირთვა 96%-დან 23%-მდე ჩამოვიდა და კონდენსატორები 64ms ციკლით ახლდება!',
    briefingDistrictNote: 'შენ შეხვედი DDR5 ოპერატიული მეხსიერების კანიონში (Memory Valley) — გიგანტური 288-პინიანი DIMM ცათამბჯენებისა და მანათობელი DRAM კონდენსატორების ტყეში. აქ CPU-ს L3 ქეშიდან მოსული სწრაფი მონაცემთა ნაკადები დროებით ინახება, ნაწილდება მისამართებად და იწმინდება Garbage Collector-ით.',
    latchFixedToast: '✓ DIMM A2/B2 ჩამკეტები ჩაჯდა! ჩაირთო 128-ბიტიანი Dual-Channel სალტე და გაიხსნა Heap პლატფორმა!',
    latchShockToast: '⚡ კონდენსატორის განმუხტვა! ჩაკეტე DDR5 Dual-Channel ფიქსატორი [E]!',
    puzzles: {
      allocTitle: 'Heap Address & Pointer Allocator · დაკარგული მონაცემების აღდგენა',
      allocDesc: 'სამი კრიტიკული მონაცემთა ნაკადი დაკარგულია: მათი მაჩვენებლები (Pointers) უთითებს NULL (0x0000) ან დაზიანებულ (0x2B00) უჯრედზე! მიანიჭე თითოეულს ცალ-ცალკე თავისუფალი (FREE) მისამართი საკმარისი მოცულობით:',
      blockLabels: {
        '0x0000': '0x0000 · NULL / BIOS Reserved (აკრძალული!)',
        '0x1A00': '0x1A00 · FREE 1024 MB',
        '0x2B00': '0x2B00 · CORRUPT ECC Sector ✕',
        '0x3C00': '0x3C00 · FREE 512 MB',
        '0x4D00': '0x4D00 · FREE 256 MB',
        '0x5E00': '0x5E00 · FREE 512 MB',
      },
      streams: {
        world: ['3D სამყაროს გეომეტრია (World State)', 'სჭირდება ≥ 512 MB თავისუფალი ბლოკი'],
        textures: ['ტექსტურების ბუფერი (Texture Atlas)', 'სჭირდება ≥ 512 MB თავისუფალი ბლოკი'],
        audio: ['აუდიო ნაკადის ბუფერი (Audio Ring)', 'სჭირდება ≥ 256 MB თავისუფალი ბლოკი'],
      },
      allocOk: '✓ სამივე მონაცემთა ბლოკი სწორ მისამართებზე დაჯდა! გაიხსნა RGB ხიდი Garbage Collector რეაქტორისკენ!',
      allocErrNull: '✕ NullPointerException! მისამართი 0x0000 ცარიელია — აირჩიე FREE ბლოკები.',
      allocErrCorrupt: '✕ მონაცემთა დაზიანება! 0x2B00 სექტორი დაზიანებულია — გადაიტანე ჯანსაღ FREE მისამართზე.',
      allocErrCollision: '✕ მისამართების შეჯახება! ორი ნაკადი ერთსა და იმავე ბლოკს აწერს თავზე — გაყავი სხვადასხვა მისამართზე.',
      allocErrSmall: '⚠ Buffer Overflow! არჩეული ბლოკის ზომა (256 MB) არ ჰყოფნის 512 MB მონაცემს!',

      gcTitle: 'Mark & Sweep Garbage Collector · Memory Leak-ის შეჩერება',
      gcDesc: 'ოპერატიული მეხსიერება 96%-ზეა გადავსებული (Out of Memory საფრთხე)! მონიშნე მხოლოდ „ობოლი“ (0 Root Refs) გაჟონილი ობიექტები (Memory Leaks) და გაუშვი Garbage Collector. ყურადღება: ცოცხალ (Active Refs > 0) ობიექტებს არ შეეხო!',
      gcObjects: {
        app_core:      'ბირთვის სცენა (Kernel & Scene Graph)',
        leak_events:   'Memory Leak: ჩარჩენილი EventListener ციკლი',
        net_buffers:   'აქტიური ქსელური სოკეტის ბუფერი',
        leak_textures: 'Memory Leak: დაუხურავი 8K ტექსტურების მასივი',
        player_state:  'კიბერ-ასტრონავტის ცოცხალი მდგომარეობა',
        leak_dom:      'Memory Leak: მოწყვეტილი DOM ხის ქეში',
      },
      gcRefBadge: refs => refs > 0 ? `🟢 ${refs} Active Refs (საჭიროა)` : '🔴 0 Refs (Memory Leak!)',
      gcSweepBtn: '⚡ გაუშვი Mark & Sweep Garbage Collector (გასუფთავება)',
      gcOk: '✓ 17.6 GB გათავისუფლდა! RAM ჩამოვიდა 23%-ზე — გადავსება შეჩერდა და გაიხსნა ხიდი XMP / Swap საცავისკენ!',
      gcErrActive: '✕ დაცვის ბლოკირება! მონიშნული გაქვს ცოცხალი ობიექტი (Active Refs > 0), რომლის წაშლაც პროგრამას გათიშავს — მოხსენი მონიშვნა მწვანე ობიექტებს!',
      gcErrNone: 'მონიშნე 0-Ref გაჟონილი (წითელი) ბლოკები და დააჭირე გასუფთავებას.',
      gcWarnRemain: n => `ჯერ კიდევ დარჩა ${n} გაჟონილი ბლოკი (Memory Leak) — მონიშნე და გაასუფთავე ყველა 0-Ref ობიექტი!`,

      xmpTitle: 'DDR5-6400 XMP ტაიმინგი, 64ms Refresh & Swap სარქველი',
      xmpDesc: 'RAM დროებითი (Volatile) მეხსიერებაა: მილიარდობით მიკრო-კონდენსატორი მუხტს მილიწამებში კარგავს და მუდმივი განახლება სჭირდება. ჩართე DDR5-6400 XMP პროფილი, 64ms Auto-Refresh და 8 GB სარეზერვო NVMe Swap:',
      xmpToggleOn: '⚡ DDR5-6400 XMP / EXPO ჩართულია (6400 MT/s · 102.4 GB/s)',
      xmpToggleOff: 'ჩართე DDR5-6400 XMP პროფილი (ახლა: JEDEC 3200 MT/s)',
      refreshToggleOn: '🔄 64ms DRAM Capacitor Auto-Refresh სინქრონშია',
      refreshToggleOff: 'ჩართე 64ms DRAM Capacitor Auto-Refresh (მუხტის შენარჩუნება)',
      swapLabel: 'აირჩიე სარეზერვო Virtual Memory (NVMe Swap / Pagefile) მოცულობა:',
      swapChoices: {
        0: '0 GB (გამორთული — OOM Crash რისკი!)',
        4: '4 GB (ნაწილობრივი ბუფერი)',
        8: '8 GB NVMe Swap სარქველი (სრული დაცვა ✓)',
      },
      xmpOk: '★ 6400 MT/s · 102.4 GB/s! ოპერატიული მეხსიერების კანიონი 100%-ით სტაბილური და ოპტიმიზებულია!',
      xmpWarn: 'ჩართე DDR5-6400 XMP, ჩართე 64ms Auto-Refresh და აირჩიე 8 GB NVMe Swap.',
    },
    victory: {
      kicker: '★ უბანი 03 წარმატებით დაიხურა · CHAPTER 3 COMPLETE',
      title: 'ოპერატიული მეხსიერების კანიონი (DDR5 Memory Valley) 102.4 GB/წმ-ზე მუშაობს!',
      sub: 'შენ ჩაკეტე 128-ბიტიანი Dual-Channel DIMM სლოტები, აღადგინე დაკარგული მონაცემები სწორი Pointer მისამართებით, Mark & Sweep Garbage Collector-ით გაასუფთავე 17.6 GB Memory Leak და აამუშავე DDR5-6400 XMP + 64ms Refresh!',
      chainTitle: 'აღდგენილი მეხსიერების არქიტექტურა:',
      chainFlow: 'CPU L3 Cache → 128-Bit Dual-Channel (DIMM A2+B2) → Heap Pointer Map → Mark & Sweep GC (23% Clean) → DDR5-6400 XMP & 64ms Refresh + 8GB Swap',
      nextDistrictTeaser: 'სამივე უბანი (NIC + CPU + DDR5 RAM) აღდგენილია! შემდეგი უბანი სამხრეთ ჰორიზონტზე: District 04 — GPU Shader Reactor',
    },
  },
  en: {
    sectorName: 'District 03 · DDR5 RAM Monolith Canyon (Memory Valley)',
    dist3Pill: '03 · RAM',
    enterRamBtn: '⚡ Enter District 03: DDR5 Memory Valley →',
    warpedRamToast: 'Arrived at District 03: DDR5 RAM Monolith Canyon!',
    allDoneTitle: 'DDR5-6400 Canyon Synchronized! Memory Leak Eliminated',
    allDoneSub: 'Dual-Channel 128-bit memory bus streams at 102.4 GB/s, lost pointers are restored, RAM load dropped from 96% to 23%, and DRAM cells refresh every 64ms!',
    briefingDistrictNote: 'You have entered DDR5 Memory Valley — a towering canyon of 288-pin DIMM monoliths and glowing DRAM capacitor wells. Here high-speed data streams from the CPU L3 Cache are dynamically allocated by hexadecimal addresses and reclaimed by the Garbage Collector.',
    latchFixedToast: '✓ DIMM A2/B2 Retention Latches locked! 128-bit Dual-Channel Bus & Heap Terrace powered!',
    latchShockToast: '⚡ DRAM Capacitor discharge! Lock the DDR5 Dual-Channel Latch switch [E]!',
    puzzles: {
      allocTitle: 'Heap Address & Pointer Allocator · Recovering Lost Data',
      allocDesc: 'Three critical data streams are lost because their pointers reference NULL (0x0000) or a faulty ECC sector (0x2B00)! Assign each stream its own FREE memory block of sufficient capacity:',
      blockLabels: {
        '0x0000': '0x0000 · NULL / BIOS Reserved (Invalid!)',
        '0x1A00': '0x1A00 · FREE 1024 MB',
        '0x2B00': '0x2B00 · CORRUPT ECC Sector ✕',
        '0x3C00': '0x3C00 · FREE 512 MB',
        '0x4D00': '0x4D00 · FREE 256 MB',
        '0x5E00': '0x5E00 · FREE 512 MB',
      },
      streams: {
        world: ['3D World Geometry State', 'Requires ≥ 512 MB FREE block'],
        textures: ['Texture Atlas Buffer', 'Requires ≥ 512 MB FREE block'],
        audio: ['Audio Ring-Buffer', 'Requires ≥ 256 MB FREE block'],
      },
      allocOk: '✓ All 3 streams mapped to valid non-overlapping Heap addresses! RGB Bridge to Garbage Collector ignited!',
      allocErrNull: '✕ NullPointerException! 0x0000 is reserved — assign valid FREE blocks.',
      allocErrCorrupt: '✕ Memory Corruption! 0x2B00 has bad DRAM cells — choose a healthy FREE address.',
      allocErrCollision: '✕ Address Collision! Two streams overwrite the same block — give each a unique address.',
      allocErrSmall: '⚠ Buffer Overflow! A 256 MB block cannot fit a 512 MB data stream!',

      gcTitle: 'Mark & Sweep Garbage Collector · Stopping the Memory Leak',
      gcDesc: 'RAM is critically overloaded at 96% (Out-of-Memory crash imminent)! Select ONLY orphaned 0-Ref leaked allocations and run Mark & Sweep. Do NOT select live objects with Active Root References!',
      gcObjects: {
        app_core:      'Kernel & Active 3D Scene Graph',
        leak_events:   'Memory Leak: Runaway EventListener Loop',
        net_buffers:   'Active Network Socket Ring-Buffer',
        leak_textures: 'Memory Leak: Unclosed 8K RenderTarget Array',
        player_state:  'Live Cyber-Astronaut Physics State',
        leak_dom:      'Memory Leak: Detached DOM Node Cache',
      },
      gcRefBadge: refs => refs > 0 ? `🟢 ${refs} Active Refs (Live)` : '🔴 0 Refs (Memory Leak!)',
      gcSweepBtn: '⚡ Run Mark & Sweep Garbage Collector',
      gcOk: '✓ Reclaimed 17.6 GB! RAM dropped to 23% — OOM averted & Bridge to XMP / Swap Vault unlocked!',
      gcErrActive: '✕ Safety Protection! You marked a live object with Active Root References (Refs > 0) — unmark green live objects first!',
      gcErrNone: 'Mark the red 0-Ref leaked allocations, then run the Garbage Collector.',
      gcWarnRemain: n => `${n} leaked block(s) still consuming RAM — mark and sweep all 0-Ref leaks!`,

      xmpTitle: 'DDR5-6400 XMP Timing, 64ms Refresh & Swap Valve',
      xmpDesc: 'DRAM is volatile: billions of tiny trench capacitors leak charge in milliseconds and require periodic refresh pulses. Enable DDR5-6400 XMP, 64ms Auto-Refresh, and an 8 GB NVMe Swap safety valve:',
      xmpToggleOn: '⚡ DDR5-6400 XMP / EXPO Profile ON (6400 MT/s · 102.4 GB/s)',
      xmpToggleOff: 'Enable DDR5-6400 XMP Profile (Current: JEDEC 3200 MT/s)',
      refreshToggleOn: '🔄 64ms DRAM Capacitor Auto-Refresh Locked',
      refreshToggleOff: 'Enable 64ms DRAM Capacitor Auto-Refresh (Prevent Charge Loss)',
      swapLabel: 'Select Emergency Virtual Memory (NVMe Swap / Pagefile) Allocation:',
      swapChoices: {
        0: '0 GB (Disabled — Hard OOM Crash Risk!)',
        4: '4 GB (Partial Spillover Buffer)',
        8: '8 GB NVMe Swap Safety Valve (Full Protection ✓)',
      },
      xmpOk: '★ 6400 MT/s · 102.4 GB/s! DDR5 Memory Valley is 100% stabilized and running at peak bandwidth!',
      xmpWarn: 'Enable DDR5-6400 XMP, enable 64ms Auto-Refresh, and select 8 GB NVMe Swap.',
    },
    victory: {
      kicker: '★ DISTRICT 03 CLEARED · CHAPTER 3 COMPLETE',
      title: 'DDR5 Memory Valley Streaming at 102.4 GB/s!',
      sub: 'You locked the 128-bit Dual-Channel DIMM latches, recovered lost data streams via valid Heap pointers, reclaimed 17.6 GB of runaway Memory Leaks with Mark & Sweep GC, and synchronized DDR5-6400 XMP + 64ms Refresh!',
      chainTitle: 'Restored Memory Architecture Pipeline:',
      chainFlow: 'CPU L3 Cache → 128-Bit Dual-Channel (DIMM A2+B2) → Heap Pointer Map → Mark & Sweep GC (23% Clean) → DDR5-6400 XMP & 64ms Refresh + 8GB Swap',
      nextDistrictTeaser: 'Three Districts (NIC + CPU + DDR5 RAM) Restored! Next Southern Horizon District: District 04 — GPU Shader Reactor',
    },
  },
};

export const RAM_NPCS = {
  memoria: {
    id: 'memoria',
    color: '#4be8ff',
    name: { ka: 'MEMORIA-8 · მეხსიერების ალოკატორი და მისამართების გიდი', en: 'MEMORIA-8 · Heap Allocator & Pointer Architect AI' },
    summary: {
      ka: 'მოგესალმები ოპერატიული მეხსიერების კანიონში (DDR5 Memory Valley)! სისტემა გადავსების ზღვარზეა (96% RAM): ჯერ კანიონის შესასვლელში ჩაკეტე DIMM სლოტების ფიქსატორი [E], რომ 128-ბიტიანი Dual-Channel სალტე ამუშავდეს. შემდეგ ამოდი Heap ტერასაზე და Pointer კონსოლში აღადგინე დაკარგული მონაცემების მისამართები. ამის შემდეგ გადადი Garbage Collector რეაქტორზე, იპოვე „ობოლი“ (0-Ref) Memory Leak ბლოკები და გაათავისუფლე მეხსიერება, ბოლოს კი XMP საცავში ჩართე DDR5-6400 სიჩქარე, 64ms განახლება და 8 GB Swap!',
      en: 'Welcome to DDR5 Memory Valley! System RAM is 96% full and near an Out-of-Memory crash: first snap the DIMM Retention Latches [E] in the slot canyon to unlock 128-bit Dual-Channel bandwidth. Next climb onto the Heap Terrace and remap the corrupted data pointers to clean FREE blocks. Then cross to the Garbage Collector Reactor to sweep the orphaned 0-Ref Memory Leaks without touching live objects, and finish at the XMP Vault by enabling DDR5-6400 timings, 64ms capacitor refresh, and an 8 GB NVMe Swap valve!',
    },
  },
};

export const RAM_MISSIONS = [
  {
    id: 'r1_dual_channel',
    xp: 140,
    waypoint: 'switch_dimm_latch',
    title: {
      ka: '1. DIMM სლოტების კანიონი: Dual-Channel ფიქსაცია',
      en: '1. DIMM Slot Canyon: Dual-Channel Latch Lock',
    },
    objective: {
      ka: 'გაიარე IMC სპილენძის ბუსტ-სალტე, მოერიდე კონდენსატორის განმუხტვებს და ჩაკეტე DIMM A2/B2 ფიქსატორი [E] 128-ბიტიანი ორარხიანი რეჟიმის გასახსნელად.',
      en: 'Sprint down the IMC copper speed-bus, dodge capacitor discharges, and lock the DIMM A2/B2 Retention Latch [E] to activate 128-bit Dual-Channel mode.',
    },
    check: ({ diag }) => diag.dualChannelOk,
  },
  {
    id: 'r2_pointer_alloc',
    xp: 180,
    waypoint: 'console_ram_alloc',
    title: {
      ka: '2. Heap მატრიცა: დაკარგული მონაცემების მისამართები',
      en: '2. Heap Matrix: Pointer & Address Recovery',
    },
    objective: {
      ka: 'ადი Heap ტერასაზე და Pointer Allocator კონსოლში სამივე მონაცემთა ნაკადს მიანიჭე უნიკალური, ჯანსაღი FREE მისამართი საკმარისი ზომით.',
      en: 'Climb onto the Heap Terrace and map all 3 lost data streams to distinct, healthy FREE hexadecimal addresses of sufficient capacity.',
    },
    check: ({ diag }) => diag.allocOk,
  },
  {
    id: 'r3_memory_leak_gc',
    xp: 190,
    waypoint: 'console_ram_gc',
    title: {
      ka: '3. Memory Leak კრიზისი: Mark & Sweep გასუფთავება',
      en: '3. Memory Leak Crisis: Mark & Sweep Garbage Collection',
    },
    objective: {
      ka: 'გადადი Garbage Collector რეაქტორზე, ამოიცანი მხოლოდ 0-Ref გაჟონილი ბლოკები (ცოცხალ ობიექტებს არ შეეხო!) და გაათავისუფლე გადავსებული RAM.',
      en: 'Cross to the Garbage Collector Reactor, mark only orphaned 0-Ref Memory Leaks while sparing live objects, and reclaim 17.6 GB of RAM.',
    },
    check: ({ diag }) => diag.gcOk,
  },
  {
    id: 'r4_xmp_refresh_swap',
    xp: 230,
    waypoint: 'console_ram_xmp',
    title: {
      ka: '4. DDR5-6400 XMP, 64ms Refresh & Swap სარქველი',
      en: '4. DDR5-6400 XMP, 64ms Refresh & Swap Safety Valve',
    },
    objective: {
      ka: 'გადადი XMP საცავში (ხიდით ან 64-ბიტიანი შატლით), ჩართე DDR5-6400 პროფილი, 64ms კონდენსატორების განახლება და 8 GB სარეზერვო Swap.',
      en: 'Reach the XMP Vault via bridge or burst shuttle, enable DDR5-6400 timings, lock 64ms capacitor auto-refresh, and allocate 8 GB NVMe Swap.',
    },
    check: ({ diag }) => diag.ramRestored,
  },
];

export const RAM_ARTIFACTS = [
  {
    id: 'art_ram_dual',
    xp: 70,
    pos: [-115.5, 1.1, -6.5],
    title: { ka: 'Dual-Channel — რატომ ვსვამთ RAM-ს A2 და B2 სლოტებში?', en: 'Dual-Channel — Why Populate DIMM Slots A2 & B2?' },
    body: {
      ka: 'როცა ორ DDR5 მოდულს დედადაფაზე ერთი სლოტის გამოტოვებით (A2 და B2) აყენებ, მეხსიერების კონტროლერი ორივეს ერთდროულად კითხულობს (2×64 = 128 ბიტი), რაც გამტარობას აორმაგებს!',
      en: 'Installing a pair of DIMMs in slots A2 and B2 engages two independent 64-bit memory channels in parallel (128-bit effective width), doubling peak memory bandwidth!',
    },
  },
  {
    id: 'art_ram_pointers',
    xp: 75,
    pos: [-146.5, 4.5, 4.0],
    title: { ka: 'მისამართები (Pointers), Stack და Heap', en: 'Memory Addresses, Stack & Heap' },
    body: {
      ka: 'RAM უზარმაზარი დანომრილი საფოსტო ყუთების ქალაქია (0x0000..0xFFFF). სწრაფი, პატარა ცვლადები ინახება Stack-ში, ხოლო დიდი დინამიკური ობიექტები — Heap-ში, რომლებსაც პროგრამა მისამართებით (Pointers) პოულობს.',
      en: 'RAM is a vast grid of numbered byte cells. Short-lived local variables push onto the fast LIFO Stack, while large dynamic 3D assets live in the Heap accessed via hexadecimal pointers.',
    },
  },
  {
    id: 'art_ram_gc',
    xp: 80,
    pos: [-136.0, 5.7, 44.0],
    title: { ka: 'Memory Leak და Garbage Collection', en: 'Memory Leaks & Mark-and-Sweep GC' },
    body: {
      ka: 'Memory Leak ხდება მაშინ, როცა პროგრამა ქმნის მონაცემებს და აღარ იყენებს, მაგრამ წაშლა ავიწყდება. Garbage Collector ეძებს ობიექტებს, რომლებთანაც ბმული აღარ მიდის (0 References) და ათავისუფლებს ადგილს.',
      en: 'A Memory Leak occurs when allocated objects are no longer needed but never released. Mark-and-Sweep GC traces from live roots and reclaims unreachable 0-reference islands.',
    },
  },
  {
    id: 'art_ram_volatile',
    xp: 80,
    pos: [-164.5, 5.9, 7.5],
    title: { ka: 'რატომ იშლება RAM გამორთვისას? (DRAM vs SSD)', en: 'Volatility: Why DRAM Wipes on Power-Off' },
    body: {
      ka: 'DRAM-ის თითოეული ბიტი უმცირესი კონდენსატორია, რომელიც მუხტს წამის მეათედში კარგავს და ყოველ 64 მილიწამში თავიდან უნდა დაიმუხტოს. დენის გათიშვისთანავე RAM სუფთავდება, SSD კი მონაცემს წლობით ინახავს.',
      en: 'Each DRAM bit sits in a microscopic capacitor that leaks charge within milliseconds and must be refreshed every 64ms. Cutting power clears RAM instantly, unlike non-volatile NAND SSDs.',
    },
  },
  {
    id: 'art_ram_secret_stack',
    xp: 150,
    pos: [-136.0, 9.6, 25.5],
    title: { ka: '★ საიდუმლო არტეფაქტი: Virtual Memory და Page Fault', en: '★ Secret Overlook: Virtual Memory & Page Tables' },
    body: {
      ka: 'DDR5 ARGB თაღის მწვერვალზე ხარ! თითოეულ პროგრამას ჰგონია, რომ მთელი მეხსიერება მარტო მას ეკუთვნის — CPU-ს MMU ბლოკი ვირტუალურ მისამართებს რეალურ RAM-ზე და NVMe Swap ფაილზე შეუმჩნევლად თარგმნის!',
      en: 'Perched atop the DDR5 ARGB arch! Every process sees its own private virtual address space — the CPU MMU translates virtual pages into physical DRAM frames or NVMe Swap on the fly!',
    },
  },
];
