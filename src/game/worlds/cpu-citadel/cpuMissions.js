// Bilingual (Georgian + English) narrative, single-screen modal briefing, 4 District 02 missions,
// interactive CPU architecture consoles, and 5 Collectible CPU Codex Artifacts for:
// District 02 — CPU Socket Citadel ("პროცესორის ციტადელი პლატაზე").

export const CPU_UI_TEXT = {
  ka: {
    sectorName: 'უბანი 02 · პროცესორის ციტადელი (CPU Socket Citadel)',
    dist1Pill: '01 · NIC',
    dist2Pill: '02 · CPU',
    enterCpuBtn: '⚡ გადასვლა უბანი 02: CPU Citadel →',
    warpedCpuToast: 'გადახვედი უბანში 02: CPU Socket Citadel!',
    allDoneTitle: 'პროცესორის ციტადელი 5.2 GHz-ზეა! ყველა ბირთვი სინქრონშია',
    allDoneSub: '8-ვე ბირთვი პარალელურად მუშაობს 56°C-ზე, L3 ქეში 97%-იან სიზუსტეზეა და ინსტრუქციების კონვეიერი სრული სისწრაფით ამუშავებს დედადაფას!',
    briefingDistrictNote: 'შენ გადმოხვედი დედადაფის მეორე დიდ უბანში (CPU Socket Citadel). აქ სპილენძის DMI სალტე უერთდება 7-ფაზიან VRM კვების კანიონს, მოოქროვილ LGA სოკეტს, 8-ბირთვიან სილიკონის კრისტალს, სპილენძის Heatpipe ხიდსა და L3 Cache საცავს.',
    vrmFixedToast: '✓ VRM-ის 7-ვე ფაზა ჩაირთო! ძაბვა დასტაბილურდა (1.15V) და სოკეტის პანდუსი გაიხსნა!',
    vrmShockToast: '⚡ არასტაბილური Vcore იმპულსი! ჩართე VRM კვების კონტროლერი [E]!',
    puzzles: {
      schedTitle: 'CPU Task Scheduler · 8-ბირთვიანი (P-Core / E-Core) განაწილება',
      schedDesc: 'ოთხივე პროცესი ახლა ერთ ბირთვზე (Core P0 = 100%) ზის, დანარჩენი 7 ბირთვი კი უსაქმოდ დგას! გადაანაწილე 3 მძიმე ამოცანა ცალ-ცალკე მძლავრ P-ბირთვებზე (P0..P3), ხოლო ფონური ინდექსაცია — ენერგოეფექტურ E-ბირთვზე (E4..E7):',
      tasks: {
        ui: ['UI & კადრების მთავარი ნაკადი', 'სჭირდება სწრაფი P-ბირთვი (დაბალი დაყოვნება)'],
        physics: ['3D ფიზიკისა და გეომეტრიის გამოთვლა', 'მძიმე მათემატიკა — ცალკე P-ბირთვი'],
        encode: ['ვიდეო ნაკადის კოდირება', 'მაღალი დატვირთვა — ცალკე P-ბირთვი'],
        bg: ['ფონური ფაილების ინდექსაცია', 'მსუბუქი ფონური საქმე — იდეალურია E-ბირთვისთვის!'],
      },
      schedOk: '✓ იდეალური პარალელიზმი! ოთხივე პროცესი სხვადასხვა ბირთვზე გადანაწილდა — გაიხსნა სპილენძის Heatpipe ხიდი ქულერისკენ!',
      schedErrCollision: '✕ ბირთვის გადატვირთვა! ორი ან მეტი პროცესი ერთსა და იმავე ბირთვზე ზის — გაშალე სხვადასხვა ბირთვზე.',
      schedErrBg: '⚠ ფონური ინდექსაცია P-ბირთვს აცდენს — გადაიტანე ის რომელიმე E-ბირთვზე (E4–E7).',
      schedErrHeavy: '⚠ მძიმე ამოცანა სუსტ E-ბირთვზე გადაიტვირთა — მძიმე ამოცანები P0–P3 ბირთვებზე დასვი!',

      coolerTitle: 'Copper Heatsink & PWM ტურბინა · Thermal Throttling-ის მოხსნა',
      coolerDesc: '8 ბირთვის პარალელურმა მუშაობამ ტემპერატურა 98°C-მდე აიყვანა! გადახურებისგან დასაცავად პროცესორმა სიხშირე 2.1 GHz-მდე დააგდო (Thermal Throttling). აირჩიე გაგრილების რეჟიმი:',
      coolerModes: {
        off: 'გამორთული (0 RPM · 98°C — Throttling 2.1 GHz!)',
        silent: 'ჩუმი რეჟიმი (900 RPM · 83°C — ჯერ კიდევ ცხელია)',
        turbo: 'Turbo PWM გაგრილება (2800 RPM · 56°C — 5.2 GHz Boost ✓)',
      },
      coolerOk: '✓ ტემპერატურა ჩამოვიდა 56°C-ზე! Thermal Throttling მოიხსნა და გაიხსნა ხიდი L3 Cache საცავისკენ!',
      coolerWarn: 'პროცესორი ისევ >80°C-ზეა და სიხშირეს ზღუდავს — ჩართე Turbo PWM გაგრილება!',

      cacheTitle: 'L3 SRAM Cache & ინსტრუქციების კონვეიერი (Pipeline)',
      cacheDesc: 'პროცესორი ყოველ ბაიტზე შორეულ DDR5 RAM-ში გარბის (100 ნწმ ლოდინი!), ხოლო ინსტრუქციის 4 საფეხური არეულია. ჩართე L3 ქეში და დაალაგე პროცესორის ციკლი სწორი თანმიმდევრობით (1. FETCH → 2. DECODE → 3. EXECUTE → 4. WRITEBACK):',
      cacheToggleOn: '⚡ L3 SRAM Cache Prefetcher ჩართულია (Hit Rate: 97% · 0.8 ns)',
      cacheToggleOff: 'ჩართე L3 SRAM Cache Prefetcher (ახლა: 14% Hit Rate)',
      pipeLabel: 'დააჭირე ორ საფეხურს ადგილების გასაცვლელად (სწორი რიგი: FETCH → DECODE → EXECUTE → WRITEBACK):',
      pipeNames: {
        fetch: 'FETCH (წამოღება)',
        decode: 'DECODE (გაშიფვრა)',
        execute: 'EXECUTE (გამოთვლა ALU)',
        writeback: 'WRITEBACK (ჩაწერა)',
      },
      cacheOk: '★ 5.2 GHz · 4.2 IPC! L3 ქეში და 4-საფეხურიანი კონვეიერი სინქრონშია — პროცესორის ციტადელი სრულად აღდგა!',
      cacheWarn: 'ჩართე L3 Cache Prefetcher და დაალაგე ოთხივე საფეხური: FETCH → DECODE → EXECUTE → WRITEBACK.',
    },
    victory: {
      kicker: '★ უბანი 02 წარმატებით დაიხურა · CHAPTER 2 COMPLETE',
      title: 'პროცესორის ციტადელი (CPU Socket Citadel) სრული სიმძლავრით მუშაობს!',
      sub: 'შენ დაასტაბილურე 7-ფაზიანი VRM კვება, პარალელურად გადაანაწილე ნაკადები P და E ბირთვებზე, მოხსენი 98°C Thermal Throttling სპილენძის რადიატორით და ააწყვე L3 Cache + Fetch-Decode-Execute-Writeback კონვეიერი!',
      chainTitle: 'აღდგენილი CPU არქიტექტურა:',
      chainFlow: '7-Phase VRM (1.15V) → LGA Socket → P/E Multi-Core Scheduler → Copper Heatpipe & PWM Cooler (56°C) → L3 Cache (97%) → Fetch · Decode · Execute · Writeback (5.2 GHz)',
      nextDistrictTeaser: 'ორივე უბანი (NIC + CPU) აღდგენილია! შემდეგი უბანი ჰორიზონტზე: District 03 — DDR5 RAM Monolith Canyon',
    },
  },
  en: {
    sectorName: 'District 02 · CPU Socket Citadel',
    dist1Pill: '01 · NIC',
    dist2Pill: '02 · CPU',
    enterCpuBtn: '⚡ Enter District 02: CPU Citadel →',
    warpedCpuToast: 'Arrived at District 02: CPU Socket Citadel!',
    allDoneTitle: 'CPU Citadel Running at 5.2 GHz! All Cores Synchronized',
    allDoneSub: 'All 8 P/E cores run in parallel at 56°C, L3 SRAM Cache hits 97%, and the 4-stage superscalar pipeline drives the entire Motherboard!',
    briefingDistrictNote: 'You have crossed onto the Motherboard’s second major neighborhood (CPU Socket Citadel). Here the copper DMI bus feeds the 7-phase VRM Power Canyon, gold-pinned LGA Socket, 8-core Silicon Die, walkable Copper Heatpipe viaduct, and L3 Cache Vault.',
    vrmFixedToast: '✓ All 7 VRM Power Phases balanced (1.15V)! Socket Access Ramp powered up!',
    vrmShockToast: '⚡ Unstable Vcore surge! Engage the VRM PWM Controller switch [E]!',
    puzzles: {
      schedTitle: 'CPU Task Scheduler · 8-Core (P-Core / E-Core) Load Balancing',
      schedDesc: 'All four workloads are jammed onto Core P0 (100% stalled) while 7 cores sit idle! Spread the 3 heavy workloads across separate P-Cores (P0..P3) and assign Background Indexing to an Efficiency E-Core (E4..E7):',
      tasks: {
        ui: ['UI & Main Frame Loop', 'Needs a fast P-Core (low latency)'],
        physics: ['3D Physics & Geometry Solver', 'Heavy math — dedicated P-Core'],
        encode: ['Video Stream Encoder', 'High compute — dedicated P-Core'],
        bg: ['Background File Indexer', 'Light background work — built for E-Cores!'],
      },
      schedOk: '✓ True Parallelism! Workloads balanced across P-Cores and E-Core — Copper Heatpipe Sky-Walk unlocked!',
      schedErrCollision: '✕ Core Bottleneck! Multiple tasks share the same core — assign each to its own core.',
      schedErrBg: '⚠ Background Indexer is wasting a P-Core — move it to an E-Core (E4–E7).',
      schedErrHeavy: '⚠ Heavy task overloaded a low-power E-Core — keep heavy tasks on P0–P3!',

      coolerTitle: 'Copper Heatsink & PWM Turbine · Eliminating Thermal Throttling',
      coolerDesc: 'Parallel multi-core load pushed die temperature to 98°C! To avoid melting, the CPU throttled down to 2.1 GHz (Thermal Throttling). Select a PWM Cooler profile:',
      coolerModes: {
        off: 'Fan Off (0 RPM · 98°C — Throttling at 2.1 GHz!)',
        silent: 'Silent Curve (900 RPM · 83°C — Still Throttling)',
        turbo: 'Turbo PWM Cooling (2800 RPM · 56°C — 5.2 GHz Boost ✓)',
      },
      coolerOk: '✓ Die cooled to 56°C! Thermal Throttling cleared & Bridge to L3 Cache Vault ignited!',
      coolerWarn: 'Die is still above 80°C and throttling — engage Turbo PWM Cooling!',

      cacheTitle: 'L3 SRAM Cache & Superscalar Instruction Pipeline',
      cacheDesc: 'The CPU is stalling 100ns on distant DDR5 RAM for every word, and its 4 pipeline stages are out of order. Enable L3 Cache Prefetch and order the pipeline: 1. FETCH → 2. DECODE → 3. EXECUTE → 4. WRITEBACK:',
      cacheToggleOn: '⚡ L3 SRAM Cache Prefetcher ON (Hit Rate: 97% · 0.8 ns)',
      cacheToggleOff: 'Enable L3 SRAM Cache Prefetcher (Current: 14% Hit Rate)',
      pipeLabel: 'Click two stages to swap them (Target order: FETCH → DECODE → EXECUTE → WRITEBACK):',
      pipeNames: {
        fetch: 'FETCH',
        decode: 'DECODE',
        execute: 'EXECUTE (ALU)',
        writeback: 'WRITEBACK',
      },
      cacheOk: '★ 5.2 GHz · 4.2 IPC! L3 Cache and 4-Stage Pipeline locked in — CPU Socket Citadel 100% restored!',
      cacheWarn: 'Enable L3 Cache Prefetcher and arrange: FETCH → DECODE → EXECUTE → WRITEBACK.',
    },
    victory: {
      kicker: '★ DISTRICT 02 CLEARED · CHAPTER 2 COMPLETE',
      title: 'CPU Socket Citadel Operating at Peak 5.2 GHz!',
      sub: 'You stabilized 7-phase VRM power, scheduled parallel threads across P-Cores and E-Cores, eliminated 98°C Thermal Throttling via the copper heatpipe turbine, and synchronized L3 Cache with the Fetch-Decode-Execute-Writeback pipeline!',
      chainTitle: 'Restored CPU Architecture Pipeline:',
      chainFlow: '7-Phase VRM (1.15V) → LGA Socket → P/E Multi-Core Scheduler → Copper Heatpipe & PWM Cooler (56°C) → L3 Cache (97%) → Fetch · Decode · Execute · Writeback (5.2 GHz)',
      nextDistrictTeaser: 'Both Districts (NIC + CPU) Restored! Next Horizon District: District 03 — DDR5 RAM Monolith Canyon',
    },
  },
};

export const CPU_NPCS = {
  kronos: {
    id: 'kronos',
    color: '#ffd166',
    name: { ka: 'KRONOS-4 · ტაქტური სიხშირისა და ბირთვების არქიტექტორი', en: 'KRONOS-4 · Master Clock & Core Scheduler AI' },
    summary: {
      ka: 'კეთილი იყოს შენი შემოსვლა პროცესორის ციტადელში (CPU Socket Citadel)! კომპიუტერის „ტვინი“ ოთხმა დაზიანებამ შეაფერხა: ჯერ სოკეტის შესასვლელთან დააბალანსე 7-ფაზიანი VRM კვების დროსელები [E], რომ ძაბვის ნახტომები შეწყდეს. შემდეგ ამოდი LGA სოკეტის კრისტალზე და Scheduler კონსოლში გაშალე გაჭედილი პროცესები P და E ბირთვებზე. როცა ბირთვები გახურდება (98°C), გადაირბინე სპილენძის Heatpipe ხიდზე PWM ქულერის ჩასართავად, ბოლოს კი L3 Cache საცავში დაალაგე ინსტრუქციების კონვეიერი (Fetch → Decode → Execute → Writeback)!',
      en: 'Welcome to the CPU Socket Citadel — the brain of the Motherboard! Four architectural faults are stalling execution: first stabilize the 7-phase VRM Power Chokes [E] at the canyon entrance. Next climb onto the LGA Silicon Die and balance the jammed threads across P-Cores and E-Cores. Once parallel load spikes die heat to 98°C, sprint across the arching Copper Heatpipe viaduct to engage the Turbo PWM Cooler, then cross to the L3 Cache Vault to align the Fetch → Decode → Execute → Writeback pipeline!',
    },
  },
};

export const CPU_MISSIONS = [
  {
    id: 'c1_vrm_phases',
    xp: 130,
    waypoint: 'switch_vrm_pwm',
    title: {
      ka: '1. VRM კანიონი: 7-ფაზიანი კვების სტაბილიზაცია',
      en: '1. VRM Canyon: 7-Phase Power Stabilization',
    },
    objective: {
      ka: 'გაიარე DMI სპილენძის ბუსტ-ბილიკი, მოერიდე Vcore ძაბვის იმპულსებს და ჩართე VRM PWM კონტროლერი [E], რომ 7-ვე ფაზამ სტაბილური 1.15V მიაწოდოს პროცესორს.',
      en: 'Cross the DMI copper speed-bus, dodge unstable Vcore arcs, and flip the VRM PWM Controller [E] to balance all 7 power phases at 1.15V.',
    },
    check: ({ diag }) => diag.vrmOk,
  },
  {
    id: 'c2_multicore_sched',
    xp: 170,
    waypoint: 'console_cpu_sched',
    title: {
      ka: '2. 8-ბირთვიანი კრისტალი: პარალელური განაწილება',
      en: '2. 8-Core Silicon Die: Parallel Thread Scheduling',
    },
    objective: {
      ka: 'ადი მოოქროვილ LGA სოკეტზე და Task Scheduler კონსოლში გადაანაწილე მძიმე პროცესები P0–P3 ბირთვებზე, ხოლო ფონური ინდექსაცია — E-ბირთვზე.',
      en: 'Climb onto the LGA Silicon Die and spread heavy threads across separate P-Cores (P0–P3) and background indexing onto an E-Core (E4–E7).',
    },
    check: ({ diag }) => diag.schedulerOk,
  },
  {
    id: 'c3_thermal_cooler',
    xp: 160,
    waypoint: 'console_cpu_cooler',
    title: {
      ka: '3. სპილენძის Heatpipe & 98°C Thermal Throttling',
      en: '3. Copper Heatpipe & 98°C Thermal Throttling',
    },
    objective: {
      ka: 'გადადი სასიარულო სპილენძის Heatpipe ხიდით გაგრილების რადიატორზე და ჩართე 11-ფრთიანი Turbo PWM ტურბინა ტემპერატურის 56°C-მდე დასაწევად.',
      en: 'Walk across the arching Copper Heatpipe bridge to the heatsink deck and engage Turbo PWM Cooling to drop die temperature from 98°C to 56°C.',
    },
    check: ({ diag }) => diag.thermalOk,
  },
  {
    id: 'c4_cache_pipeline',
    xp: 220,
    waypoint: 'console_cpu_cache',
    title: {
      ka: '4. L3 Cache & ინსტრუქციების კონვეიერი (5.2 GHz)',
      en: '4. L3 SRAM Cache & Instruction Pipeline (5.2 GHz)',
    },
    objective: {
      ka: 'გადადი L3 Cache საცავში, ჩართე Cache Prefetcher და დაალაგე ციკლი: FETCH → DECODE → EXECUTE → WRITEBACK.',
      en: 'Cross to the L3 SRAM Cache Vault, enable Cache Prefetcher, and order the pipeline: FETCH → DECODE → EXECUTE → WRITEBACK.',
    },
    check: ({ diag }) => diag.cpuRestored,
  },
];

export const CPU_ARTIFACTS = [
  {
    id: 'art_cpu_vrm',
    xp: 60,
    pos: [-44.5, 1.1, 13.5],
    title: { ka: 'VRM — პროცესორის კვების ფაზები', en: 'VRM — Multi-Phase CPU Power' },
    body: {
      ka: 'კვების ბლოკიდან მოდის 12 ვოლტი, პროცესორის ნანომეტრულ ტრანზისტორებს კი მხოლოდ ~1.1 ვოლტი და უზარმაზარი დენი (100+ ამპერი) სჭირდება. VRM-ის 7 ფაზა მორიგეობით მუშაობს, რომ ძაბვა არ გაცხელდეს და არ ითამაშოს.',
      en: 'The PSU supplies 12V, while billions of nanometer CPU transistors need ~1.1V at over 100 Amps. Multiple VRM phases interleave pulses for rock-steady voltage.',
    },
  },
  {
    id: 'art_cpu_cores',
    xp: 70,
    pos: [-88.5, 4.7, 25.0],
    title: { ka: 'P-ბირთვები და E-ბირთვები (ჰიბრიდული CPU)', en: 'P-Cores vs E-Cores (Hybrid Architecture)' },
    body: {
      ka: 'თანამედროვე პროცესორებს ორი ტიპის ბირთვი აქვს: დიდი Performance (P) ბირთვები თამაშებისა და მთავარი ნაკადისთვის, და პატარა Efficiency (E) ბირთვები ფონური დავალებებისთვის.',
      en: 'Modern CPUs combine wide high-clock Performance (P) cores for latency-critical tasks with compact Efficiency (E) cores that handle background threads using minimal watts.',
    },
  },
  {
    id: 'art_cpu_thermal',
    xp: 70,
    pos: [-54.0, 5.4, 48.0],
    title: { ka: 'სპილენძის Heatpipe და Thermal Throttling', en: 'Copper Heatpipes & Thermal Throttling' },
    body: {
      ka: 'სპილენძის მილების შიგნით სითხე ცხელ პროცესორთან ორთქლდება, გარბის რადიატორის ფირფიტებისკენ, იქ გრილდება და უკან ბრუნდება. თუ ქულერი გაჩერდა, CPU ~100°C-ზე თავად იგდებს სიხშირეს, რომ არ დაიწვას!',
      en: 'Inside hollow copper heatpipes, working fluid vaporizes over the hot CPU die and condenses at the fin stack. Above ~95–100°C, CPUs self-throttle clock speed to prevent silicon damage.',
    },
  },
  {
    id: 'art_cpu_cache',
    xp: 80,
    pos: [-103.5, 5.9, 8.5],
    title: { ka: 'L1 / L2 / L3 ქეში — რატომ არ ჰყოფნის RAM?', en: 'L1 / L2 / L3 SRAM Cache Hierarchy' },
    body: {
      ka: '5 GHz-ზე პროცესორის 1 ტაქტი 0.2 ნანოწამია, DDR5 RAM-დან მონაცემის მოტანას კი ~80 ნანოწამი (400 ტაქტი!) სჭირდება. ამიტომ კრისტალზევე ჩაშენებულია უსწრაფესი L1/L2/L3 SRAM ქეშ-მეხსიერება.',
      en: 'At 5 GHz one clock cycle is 0.2 ns, while main DDR5 RAM takes ~80 ns (400 cycles!). On-die L1/L2/L3 SRAM caches keep hot data <1–4 ns away from the cores.',
    },
  },
  {
    id: 'art_cpu_secret_pipe',
    xp: 140,
    pos: [-66.0, 9.4, 33.5],
    title: { ka: '★ საიდუმლო არტეფაქტი: კონვეიერი და Branch Prediction', en: '★ Secret Overlook: Instruction Pipeline & Branch Prediction' },
    body: {
      ka: 'Heatpipe-ის თაღზე Jetpack-ით ახვედი! პროცესორი ერთ ინსტრუქციას კი არ ელოდება — სანამ ერთი ითვლება (Execute), მეორე იშიფრება (Decode), მესამე კი უკვე მოაქვს (Fetch), და ~95% სიზუსტით წინასწარ იცნობს if/else განშტოებებს!',
      en: 'Atop the copper heatpipe arch! Superscalar CPUs overlap Fetch, Decode, Execute, and Writeback across dozens of in-flight instructions, predicting if/else branches with >95% accuracy!',
    },
  },
];
