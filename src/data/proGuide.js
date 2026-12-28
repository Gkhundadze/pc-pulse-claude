// Pro / Senior Engineering Field Guide (active when Depth Mode = "Pro").
// Provides BOTH:
//   1. PRO_WORLD_GUIDE[worldId] — multi-dimensional chapter architecture (specs, 3–4 System Design matrices, production incidents, tools)
//   2. PRO_NODE_GUIDE[`${worldId}:${nodeId}`] — bespoke deep internals, patterns, failure modes & diagnostics for ALL 73 nodes!
const bi = (ka, en) => ({ ka, en });
const list = pairs => ({ ka: pairs.map(p => p[0]), en: pairs.map(p => p[1]) });

export const PRO_WORLD_GUIDE = {
  macro: {
    underHood: bi(
      'ნებისმიერი თანამედროვე ციფრული პროდუქტი განაწილებული სისტემაა: კლიენტის სილიკონზე მუშაობს OS Kernel (Ring 0) და იზოლირებული ბრაუზერის პროცესები (Browser, Renderer, GPU, Network, Storage), ხოლო ქსელის მეორე მხარეს — Anycast Edge CDN, Stateless API კონტეინერები, ACID მონაცემთა ბაზები და HBM GPU კლასტერები.',
      'Every modern digital product is a distributed system spanning local silicon, a Ring-0 OS Kernel, multi-process browser sandboxes, Anycast Edge CDNs, stateless API fleets, ACID databases, and GPU inference clusters.',
    ),
    specs: ['16.6ms Frame (60fps)', 'L1 1ns → WAN 60ms', 'TLS 1.3 + QUIC 0-RTT', 'Site Isolation Sandbox'],
    decisions: [
      { q: bi('ლოკალური (On-Device) vs ღრუბლოვანი (Cloud) გამოთვლა', 'On-Device Client vs Cloud Execution'), a: bi('მყისიერი ინტერაქცია (<16ms), კონფიდენციალურობა და Offline რეჟიმი → Local-First (IndexedDB / OPFS / WebGPU); საერთო სიმართლის წყარო, ტრანზაქციები და მძიმე LLM მოდელები → Cloud.', 'Sub-16ms UI, privacy & offline resilience → Local-First client; shared truth, financial rules & frontier LLMs → Cloud.') },
      { q: bi('სად უნდა ცხოვრობდეს State განაწილებულ სისტემაში?', 'Where Should State Live Across the Stack?'), a: bi('გასაზიარებელი ფილტრი/გვერდი → URL; სერვერის მონაცემის ასლი → Query Cache / CDN; დროებითი ფორმა/ანიმაცია → ლოკალური UI RAM; მუდმივი ჩანაწერი → ACID Database.', 'Shareable view → URL; remote snapshot → Query Cache/CDN; ephemeral input → UI RAM; durable truth → ACID DB.') },
      { q: bi('სინქრონული მოთხოვნა vs Event-Driven ნაკადი', 'Request/Response vs Event-Driven Streams'), a: bi('მომხმარებლის მყისიერი CRUD მოქმედება → HTTP REST/RPC; მძიმე ფონური საქმე (ვიდეო, AI, ელფოსტა) → Message Queue + SSE/WebSocket სტატუსი.', 'Immediate CRUD → HTTP RPC/REST; heavy async jobs (video, AI, billing) → Queue + SSE/WebSocket progress.') },
      { q: bi('ინჟინრის მთავარი როლი AI-ს ეპოქაში', 'The Engineer’s Role in the AI Era'), a: bi('კოდის სტრიქონებს AI წამებში წერს; ადამიანის შეუცვლელი საქმეა სისტემის საზღვრების, მონაცემთა კონტრაქტების, უსაფრთხოებისა და Fault-Tolerance-ის დაპროექტება.', 'AI generates syntax at zero cost; human leverage lives in system boundaries, data contracts, security invariants, and fault tolerance.') },
    ],
    incidents: list([
      ['Cascading Retry Storm: სერვერის შენელებისას ათასობით კლიენტი მყისიერად იმეორებს მოთხოვნას და ბოლომდე აქცევს სისტემას → გამოსავალი: Exponential Backoff + Jitter + Circuit Breaker.', 'Cascading Retry Storm: synchronized client retries crush a recovering API → Fix: Exponential Backoff + Jitter + Circuit Breakers.'],
      ['Client-Side Trust Leak: ფასის ან უფლების მხოლოდ ფრონტენდზე შემოწმება → გამოსავალი: ნულოვანი ნდობა კლიენტისადმი, ავტორიზაცია სერვერსა და DB RLS დონეზე.', 'Client-Side Trust Leak: enforcing permissions or prices only in UI JS → Fix: Zero-trust server validation & DB Row-Level Security.'],
      ['Main-Thread Starvation: მძიმე JSON პარსინგი და სინქრონული რენდერი ერთდროულად ყინავს UI-ს → გამოსავალი: Streaming, Web Workers და GPU Compositor ფენები.', 'Main-Thread Starvation: heavy JSON parsing + layout thrashing freezes input → Fix: Streaming, Web Workers, and GPU-composited layers.'],
    ]),
    tools: ['Chrome DevTools Performance', 'Network Waterfall & HAR', 'OpenTelemetry Traces', 'OS Activity / Task Manager'],
  },

  hardware: {
    underHood: bi(
      'თანამედროვე პროცესორი (CPU) ასრულებს ინსტრუქციებს Superscalar Pipeline-ით, Branch Prediction-ითა და Out-of-Order Execution-ით. 1 ნანოწამში ელექტრული სიგნალი სპილენძში ~20 სმ-ს გადის, ამიტომ ფიზიკური გეომეტრია განსაზღვრავს ჩიპის არქიტექტურას, ხოლო GPU ათასობით SIMD ბირთვით ერთდროულად ამუშავებს პიქსელებსა და ტენზორებს.',
      'Modern CPUs execute instructions out-of-order across superscalar pipelines with ~95% accurate branch predictors, while GPUs run thousands of SIMD ALUs in lockstep across pixels and matrix tensors.',
    ),
    specs: ['3–5 GHz (0.25ns Cycle)', 'PCIe 5.0 ~64 GB/s', '60–120Hz Scanout', 'UTF-8 (1–4 Bytes/Char)'],
    decisions: [
      { q: bi('CPU vs GPU vs NPU გამოთვლა', 'CPU vs GPU vs NPU Workloads'), a: bi('რთული `if/else` განშტოებები, OS და DOM ხე → CPU; მილიონობით პიქსელი, 3D შეიდერი და დიდი მატრიცები → GPU; დაბალენერგიული ლოკალური AI ინფერენსი → NPU.', 'Branchy sequential logic (OS, DOM) → CPU; massively parallel shaders & matrices → GPU; low-wattage local AI inference → NPU.') },
      { q: bi('Unified Memory (SoC) vs დისკრეტული VRAM', 'Unified SoC Memory vs Discrete PCIe VRAM'), a: bi('Apple Silicon-ის მსგავსი Unified RAM აქრობს CPU↔GPU კოპირების ხარჯს; დისკრეტული GPU კი იძლევა მაქსიმალურ HBM/GDDR გამტარობას (>1 TB/s).', 'Unified SoC memory eliminates PCIe copy overhead; discrete GPUs maximize raw GDDR/HBM bandwidth (>1 TB/s).') },
      { q: bi('ტექსტური JSON vs ბინარული პროტოკოლი (Protobuf / ArrayBuffer)', 'Text JSON vs Binary ArrayBuffer / Protobuf'), a: bi('ადამიანისთვის წაკითხვადი API და დებაგი → UTF-8 JSON; 3D გეომეტრია, აუდიო/ვიდეო და WebGL/WebGPU ბუფერები → პირდაპირი `Float32Array` / ბინარული ნაკადი.', 'Human-debuggable APIs → UTF-8 JSON; 3D meshes, media & GPU buffers → zero-copy typed binary arrays.') },
    ],
    incidents: list([
      ['Thermal Throttling: გაუმართავი გაგრილებისას 95°C-ზე CPU კვეთს სიხშირეს 4.5GHz → 1.2GHz-მდე და კადრების დრო 3-ჯერ იზრდება.', 'Thermal Throttling: above ~95°C, DVFS slashes CPU/GPU clocks by 60%+, tripling frame times unexpectedly.'],
      ['IEEE-754 Float Precision Bug: `0.1 + 0.2 === 0.30000000000000004` ბინარული წილადის გამო — ფინანსური თანხები ყოველთვის მთელ თეთრებში/ცენტებში (`integer`) დაითვალე!', 'IEEE-754 Floating-Point Drift: binary float rounding breaks currency math — store money as integer cents/tetri!'],
      ['PCIe Bottleneck: ყოველ კადრზე დიდი ტექსტურის CPU-დან GPU-ში თავიდან ატვირთვა კლავს FPS-ს — ატვირთე ერთხელ VRAM-ში (როგორც ამ აპის `Routes` ტექსტურა!).', 'Per-Frame CPU→GPU Upload Stall: re-uploading megabytes across PCIe stalls frames — keep hot buffers resident in VRAM.'],
    ]),
    tools: ['HWiNFO / powermetrics', 'RenderDoc / Spector.js (WebGL)', 'Compiler Explorer (Godbolt)', 'UTF-8 Byte Inspector'],
  },

  memory: {
    underHood: bi(
      'მეხსიერების იერარქია ეფუძნება Locality of Reference პრინციპს: CPU კითხულობს 64-ბაიტიან Cache Line-ებს L1/L2/L3-ში (~1–12ns), DRAM-ს სჭირდება ~80ns, NVMe SSD-ს ~70,000ns. OS იყენებს Virtual Memory გვერდებს (4KB/16KB) და თავისუფალ RAM-ს აქცევს დისკის გამჭვირვალე Page Cache-ად.',
      'Memory architecture exploits spatial & temporal locality: 64-byte cache lines feed L1/L2/L3 (~1–12ns), DRAM (~80ns), and NVMe Flash (~70µs), orchestrated by OS 4KB/16KB virtual memory page tables.',
    ),
    specs: ['64-Byte Cache Line', 'L1 ~1ns vs RAM ~80ns', 'NVMe PCIe 4 ~7 GB/s', '3-2-1 Backup Rule'],
    decisions: [
      { q: bi('მონაცემთა სტრუქტურა: Array of Objects vs TypedArrays (SoA)', 'Object Graphs vs Contiguous TypedArrays'), a: bi('ჩვეულებრივი ბიზნეს-მოდელი → JS/TS ობიექტები; 50,000+ ნაწილაკი/ჩანაწერი → უწყვეტი `Float32Array` (CPU Cache Miss მცირდება 10-ჯერ!).', 'Business entities → normal objects; 50k+ particles/rows → contiguous TypedArrays to eliminate CPU cache misses.') },
      { q: bi('ბრაუზერის მეხსიერება: Memory vs LocalStorage vs IndexedDB / OPFS', 'In-Memory vs LocalStorage vs IndexedDB / OPFS'), a: bi('`localStorage` სინქრონულია და ბლოკავს Main Thread-ს (მხოლოდ პატარა პარამეტრებისთვის <50KB); დიდი ქეში, ფაილები და Offline ბაზა → `IndexedDB` ან `OPFS`.', '`localStorage` is synchronous and blocks UI (keep <50KB); large datasets & files belong in async `IndexedDB` or `OPFS`.') },
      { q: bi('Write-Through vs Write-Back Caching', 'Write-Through vs Write-Back Durability'), a: bi('ფინანსური და კრიტიკული დოკუმენტი → სინქრონული ჩაწერა + WAL ჟურნალი (`fsync`); მაღალი სიხშირის ტელემეტრია → ბუფერირებული Write-Back.', 'Critical user work → durable journaled write (`fsync`/WAL); high-rate telemetry → buffered batch writes.') },
    ],
    incidents: list([
      ['Swap Thrashing: როცა აქტიური პროცესების Working Set აჭარბებს ფიზიკურ RAM-ს, OS იწყებს SSD-ზე გვერდების მუდმივ გადაწერას და სისტემა 50-ჯერ ნელდება.', 'Swap Thrashing: exceeding physical RAM forces constant page faults to SSD, degrading latency by two orders of magnitude.'],
      ['SSD Write Amplification & 99% Full: თავისუფალი ბლოკების გარეშე NAND კონტროლერს უწევს მთელი Erase Block-ების გადაწერა, რაც სიჩქარეს კლავს.', 'NAND Write Amplification: above ~90–95% capacity, SSD garbage collection stalls writes dramatically.'],
      ['Silent Bit-Rot / Single-Copy Loss: RAID ან Cloud Sync არ უდრის ვერსიირებულ Backup-ს — შემთხვევით წაშლილი ფაილი მყისიერად იშლება სინქრონულ ასლშიც!', 'Sync !== Backup: cloud sync replicates accidental deletions immediately unless immutable version history / snapshots are enabled.'],
    ]),
    tools: ['Chrome Memory Heap Snapshot', 'RAMMap / vm_stat', 'CrystalDiskMark / fio', 'TreeSize / WizTree'],
  },

  os: {
    underHood: bi(
      'პროცესორი აპარატურულად კეტავს აპლიკაციებს Ring 3-ში (User Mode), ხოლო OS Kernel მუშაობს Ring 0-ში. ფაილის წაკითხვა, სოკეტის გახსნა ან მეხსიერების გამოყოფა ხდება `syscall` გადასვლით. MMU თითოეულ პროცესს აძლევს იზოლირებულ ვირტუალურ მისამართთა სივრცეს (ASLR დაცვით), ხოლო Preemptive Scheduler ანაწილებს CPU Quantum-ებს.',
      'Hardware privilege rings confine apps to Ring 3 while the Kernel runs in Ring 0. Every I/O operation crosses a `syscall` boundary, while the MMU isolates per-process virtual address spaces.',
    ),
    specs: ['Ring 0 Kernel / Ring 3 User', '4KB/16KB MMU Pages', 'Preemptive Time-Slicing', 'POSIX / Win32 API'],
    decisions: [
      { q: bi('მრავალი პროცესი (Multi-Process) vs მრავალი ნაკადი (Multi-Thread)', 'Multi-Process vs Multi-Threaded Design'), a: bi('კრაშისა და უსაფრთხოების მკაცრი იზოლაცია (Chrome ტაბები, კონტეინერები) → ცალკე პროცესები; სწრაფი საერთო მეხსიერება → Threads / SharedArrayBuffer.', 'Fault & security isolation (browser tabs, plugins) → Processes; shared-memory compute → Threads/Workers.') },
      { q: bi('Blocking I/O vs Event-Driven Non-Blocking I/O (`epoll` / `IOCP` / `io_uring`)', 'Thread-per-Connection vs Async Event I/O'), a: bi('ათასობით პარალელური კავშირისას (Node.js, Nginx, Go) ასინქრონული OS I/O მულტიპლექსირება ზოგავს გიგაბაიტობით Thread Stack RAM-ს.', 'Non-blocking OS event notification (`IOCP`/`epoll`/`io_uring`) handles 50k+ sockets without thread-stack exhaustion.') },
      { q: bi('VM (ვირტუალური მანქანა) vs Linux Container (Docker)', 'Full Virtual Machine vs Container'), a: bi('სრული OS იზოლაცია და განსხვავებული Kernel → VM; მსუბუქი, წამში გასაშვები სერვისები საერთო Linux Kernel-ზე (`namespaces` + `cgroups`) → Container.', 'Untrusted multi-tenant kernel isolation → VM; fast microservice packaging via namespaces & cgroups → Containers.') },
    ],
    incidents: list([
      ['Kernel-Mode Driver Crash (BSOD / Kernel Panic): User-space აპის შეცდომა მხოლოდ იმ აპს ხურავს, მაგრამ Ring 0 დრაივერის შეცდომა მთელ OS-ს აჩერებს!', 'Ring-0 Driver Fault (BSOD): unlike user-space crashes, a memory bug inside a kernel driver halts the entire OS immediately.'],
      ['File Descriptor / Handle Leak: გაუხურავი ფაილები ან სოკეტები ავსებს OS ლიმიტს (`EMFILE: too many open files`) და სერვისი ახალ კავშირს ვეღარ იღებს.', 'Descriptor Exhaustion (`EMFILE`): leaking unclosed sockets or files hits OS ulimits and blocks all new connections.'],
      ['Privilege Escalation: პროგრამის `Administrator` / `sudo` უფლებით გაშვება აუქმებს User-space საზღვრებს.', 'Over-Privileged Execution: running everyday tools as Admin/root lets any compromised dependency modify system binaries.'],
    ]),
    tools: ['Sysinternals Process Explorer', 'strace / ProcMon', 'perf / Instruments', 'htop / Resource Monitor'],
  },

  internet: {
    underHood: bi(
      'ქსელი მუშაობს შრეებად (L2 Wi-Fi/Ethernet ფრეიმები → L3 IP პაკეტები + BGP მარშრუტიზაცია → L4 TCP/UDP/QUIC → L7 HTTP/DNS). სახლის როუტერი აკეთებს NAT თარგმანს (`192.168.x.x:port` ↔ საჯარო IP). ოპტიკურ ბოჭკოში სინათლის სიჩქარეა ~200,000 კმ/წმ (ვაკუუმზე ~33%-ით ნელი მინის გარდატეხის გამო).',
      'Networking layers frames (L2), IP packets & BGP routing (L3), TCP/QUIC transport (L4), and HTTP/DNS (L7). Light in glass fiber travels at ~200,000 km/s, setting a hard physical floor on global RTT.',
    ),
    specs: ['Light in Fiber: 200km/ms', 'MTU 1500 Bytes', 'TCP 3-Way + TLS vs QUIC', 'NAT + BGP Anycast'],
    decisions: [
      { q: bi('HTTP/1.1 vs HTTP/2 vs HTTP/3 (QUIC)', 'HTTP/1.1 vs HTTP/2 vs HTTP/3 (QUIC)'), a: bi('HTTP/2 ატარებს მრავალ მოთხოვნას 1 TCP არხში, მაგრამ 1 დაკარგული პაკეტი ყველა ნაკადს აყოვნებს; HTTP/3 (QUIC UDP-ზე) ამას აგვარებს — იდეალურია მობილური/Wi-Fi ქსელისთვის!', 'HTTP/2 multiplexes over one TCP socket; HTTP/3 (QUIC over UDP) eliminates TCP head-of-line blocking on lossy Wi-Fi/5G.') },
      { q: bi('Wi-Fi (2.4GHz vs 5/6GHz) vs Gigabit Ethernet', '2.4GHz vs 5/6GHz Wi-Fi vs Ethernet'), a: bi('2.4GHz გადის შორს კედლებში, მაგრამ ნელია და გადატვირთული; 5/6GHz სწრაფია ახლო დისტანციაზე; Ethernet სრულად აქრობს Jitter-სა და Packet Loss-ს.', '2.4GHz penetrates walls; 5/6GHz delivers high throughput nearby; wired Ethernet guarantees zero radio jitter.') },
      { q: bi('DNS TTL სტრატეგია', 'DNS TTL Caching Trade-off'), a: bi('გრძელი TTL (1 სთ+) აჩქარებს გახსნას ქეშიდან; დეპლოისა და სერვერის გადართვის წინ დაწიე TTL 60 წამამდე სწრაფი Failover-ისთვის.', 'High TTL speeds repeat lookups; lower TTL (30–60s) before migrations enables rapid DNS failover.') },
    ],
    incidents: list([
      ['Bufferbloat: როცა დიდი ფაილის ატვირთვა ავსებს როუტერის ბუფერს და Ping 25ms-დან 900ms-მდე ხტება → გამოსავალი: SQM / FQ-CoDel რიგის მართვა.', 'Bufferbloat: saturating upload queues spikes interactive ping from 25ms to 900ms+ → Fix: SQM / FQ-CoDel smart queueing.'],
      ['BGP Route Leak / Fiber Cut: ზღვის კაბელის დაზიანებისას BGP გადადის სარეზერვო გზაზე — ლატენტობა იზრდება, ამიტომ კლიენტს სჭირდება გონივრული Timeout.', 'Undersea Fiber Cut / BGP Detour: automatic rerouting adds +80–150ms RTT — avoid brittle 100ms hardcoded timeouts.'],
      ['DNS Outage ("It’s Always DNS"): სერვერი მუშაობს, მაგრამ ვადაგასული დომენი ან არასწორი NS ჩანაწერი თიშავს მთელ სერვისს.', 'DNS Misconfiguration: live servers become unreachable worldwide when NS/A records expire or break DNSSEC.'],
    ]),
    tools: ['ping / traceroute / mtr', 'dig / nslookup', 'Wireshark', 'Cloudflare Radar'],
  },

  cloud: {
    underHood: bi(
      'თანამედროვე Cloud არქიტექტურა მკაცრად მიჯნავს Stateless Compute შრეს (რომელიც წამებში მრავლდება Load Balancer-ის უკან) და Stateful Data შრეს (Primary PostgreSQL + Streaming WAL Read Replicas + Redis ქეში + Object Storage / Edge CDN). ყველა მუტაცია იცავს Idempotency-სა და ACID ტრანზაქციებს.',
      'Production cloud architecture decouples horizontally auto-scaled stateless API containers from stateful ACID storage (Primary DB + WAL Read Replicas + Redis + Object Storage/CDN).',
    ),
    specs: ['99.95% SLA (~4.3h/yr)', 'CDN Hit <15ms', 'p99 Latency Metric', 'ACID + WAL Replicas'],
    decisions: [
      { q: bi('Edge CDN Cache vs Origin API vs Database', 'What to Serve from CDN vs API vs DB'), a: bi('სტატიკური JS/CSS/მედია (`Cache-Control: immutable`) და საჯარო გვერდები (`stale-while-revalidate`) → CDN; პერსონალური ბიზნეს-ლოგიკა → API + DB.', 'Immutable assets & public content → Edge CDN; personalized mutations & auth checks → Origin API + DB.') },
      { q: bi('SQL (PostgreSQL) vs NoSQL / Key-Value vs Object Storage', 'Relational SQL vs KV Cache vs Object Blob'), a: bi('ურთიერთდაკავშირებული მონაცემები და ტრანზაქციები → PostgreSQL; მილიწამიანი სესიები/Rate-Limit → Redis; ფოტოები/ვიდეო/ბექაფები → S3/R2 Object Storage.', 'Structured relational integrity → PostgreSQL; ephemeral counters/sessions → Redis; media files → S3/R2.') },
      { q: bi('Polling vs Server-Sent Events (SSE) vs WebSockets', 'Polling vs SSE vs WebSockets'), a: bi('იშვიათი განახლება → TanStack Query; ცალმხრივი ლაივ ნაკადი (AI ტოკენები, ლოგები) → SSE HTTP/2-ზე; ორმხრივი დაბალლატენტური ჩატი/თამაში → WebSockets.', 'Periodic refresh → Query; server-to-client streams (LLM tokens) → SSE; duplex real-time collab → WebSockets.') },
    ],
    incidents: list([
      ['Cache Stampede (Thundering Herd): პოპულარული ქეშის ვადის გასვლისას 50,000 მოთხოვნა ერთდროულად ეცემა ბაზას → გამოსავალი: `stale-while-revalidate` + Request Coalescing.', 'Cache Stampede: a hot cache key expires and 50,000 concurrent requests hammer Postgres → Fix: Request coalescing & SWR.'],
      ['N+1 Database Query: 100 ელემენტიანი სიისთვის API აგზავნის 101 ცალკე SQL მოთხოვნას → გამოსავალი: `JOIN` / batch `WHERE id = ANY($1)` + `EXPLAIN ANALYZE`.', 'N+1 Query Explosion: looping 100 individual SQL queries per HTTP request → Fix: single batched JOIN/IN query + indexes.'],
      ['Double Charge on Network Retry: მომხმარებელი მეორედ აჭერს გადახდას ნელ ქსელზე → გამოსავალი: `Idempotency-Key` ჰედერი სერვერზე!', 'Duplicate Mutation on Retry: weak mobile signal triggers a retry that charges twice → Fix: enforce unique `Idempotency-Key`.'],
    ]),
    tools: ['EXPLAIN (ANALYZE, BUFFERS)', 'Grafana / Prometheus p99', 'curl -I (Cache Headers)', 'Sentry / Datadog APM'],
  },

  browser: {
    underHood: bi(
      'ბრაუზერი პატარა ოპერაციული სისტემაა: მთავარი Browser პროცესი მართავს ფანჯრებსა და ქსელის უსაფრთხოებას, ხოლო თითოეული საიტი (Origin) იკეტება არაპრივილეგირებულ Sandbox Renderer პროცესში (Blink/WebKit + V8/JSC). ცალკე GPU პროცესი აერთიანებს ტაბების Compositor ტექსტურებს ეკრანზე 60–120fps-ით.',
      'A modern browser is a mini-OS: a privileged Browser coordinator, isolated Network/Storage services, per-origin sandboxed Renderer processes (HTML/CSS/JS), and a dedicated GPU Compositor process.',
    ),
    specs: ['Site Isolation per Origin', 'CRP: HTML→DOM+CSSOM→GPU', 'Core Web Vitals (LCP/INP/CLS)', 'Same-Origin Policy'],
    decisions: [
      { q: bi('Multi-Page App (MPA / SSR) vs Single-Page App (SPA) vs Hybrid', 'MPA / SSR vs SPA vs Islands/RSC'), a: bi('სტატიები, მარკეტინგი და SEO → სერვერული HTML / SSG; მდიდარი ინტერაქტიული სამუშაო გარემო (Figma, დეშბორდი) → SPA; შერეული E-commerce → SSR + კლიენტის კუნძულები.', 'Content & SEO → SSR/SSG; stateful creative tools/dashboards → SPA; e-commerce → Hybrid SSR/RSC.') },
      { q: bi('Cookie vs localStorage vs sessionStorage vs Cache API', 'Cookies vs Web Storage vs Cache API'), a: bi('Auth სესია → `HttpOnly; Secure; SameSite` Cookie; UI თემა/ენა → `localStorage`; ოფლაინ ასეტები → Service Worker `Cache API`.', 'Session auth → `HttpOnly` Cookie; non-sensitive UI prefs → `localStorage`; offline assets → `Cache API`.') },
      { q: bi('როდის ჩავიდეთ HTML / CSS / JS / WebApp მე-2 დონის სამყაროებში?', 'Navigating Browser Subsystems (Level 2)'), a: bi('სტრუქტურა, SEO და A11y → HTML (დონე 2); ვიზუალი, Grid და 60fps ანიმაცია → CSS (დონე 2); ასინქრონული ლოგიკა → JS (დონე 2); კომპონენტური მასშტაბირება → React/TS (დონე 2).', 'Semantics/A11y → HTML L2; Layout/60fps → CSS L2; Async runtime → JS L2; Scalable apps → React/TS L2.') },
    ],
    incidents: list([
      ['Render-Blocking Waterfall: `<head>`-ში ჩასმული დიდი CSS და `defer`-ის გარეშე JS 3 წამით ტოვებს თეთრ ეკრანს.', 'Render-Blocking Head Assets: synchronous scripts and unsplit CSS delay First Contentful Paint by seconds.'],
      ['Tab OOM Crash (Out of Memory): გაუწმენდავი Event Listener-ები ან უზარმაზარი DOM სია (>20,000 კვანძი ვირტუალიზაციის გარეშე) ტაბს 2GB+ RAM-ზე წევს.', 'Tab Memory Exhaustion: detached DOM trees or 20k unvirtualized rows crash mobile browser tabs.'],
      ['Stale Cache Trap: `index.html`-ის აგრესიულად დაქეშვა ჰეშის გარეშე მომხმარებელს ძველ გატეხილ JS ბანდლზე ტოვებს.', 'Cached HTML Mismatch: caching `index.html` aggressively while hashed JS chunks rotate causes chunk-load 404 errors.'],
    ]),
    tools: ['DevTools Elements & Network', 'Lighthouse / CrUX Vitals', 'Browser Task Manager (Shift+Esc)', 'Application → Storage/Cookies'],
  },

  code: {
    underHood: bi(
      'პროგრამული ინჟინერია აკავშირებს ადამიანის დომენურ მოდელსა და მანქანურ შესრულებას: Source Code → Lexer/Parser (AST) → Type Checker → Bundler / JIT Compiler → Machine Code. გუნდური სიმწიფე ეფუძნება Git ტოტებს, ავტომატურ CI ტესტებს, კოდ-რევიუსა და Production Observability-ს.',
      'Software engineering bridges human domain models and silicon via AST parsing, static type verification, JIT/AOT compilation, Git version control, automated CI pipelines, and live telemetry.',
    ),
    specs: ['Big-O: O(1) / O(log n) / O(n)', 'AST → Bytecode → JIT', 'Test Trophy (Static+Int+E2E)', 'CI/CD + Git Branches'],
    decisions: [
      { q: bi('ალგორითმული არჩევანი: Array `.find()` vs `Map` / `Set`', 'Linear Scan O(n) vs Hash Lookup O(1)'), a: bi('20 ელემენტამდე მარტივი მასივი სრულიად საკმარისია; 1,000+ ელემენტის ერთმანეთთან შეჯერებისას `Map`/`Set` ცვლის $O(n^2)$ ჭედვას მყისიერ $O(n)$-ად.', 'Small lists (<50) → plain arrays; joining or deduplicating 1,000+ records → `Map`/`Set` turns 400ms O(n²) stalls into 2ms O(n).') },
      { q: bi('ტესტირების სტრატეგია (Testing Trophy)', 'Where to Invest Testing Effort'), a: bi('საფუძველი: მკაცრი TypeScript + Linter; შუაგული: კომპონენტებისა და ბიზნეს-ლოგიკის Integration ტესტები; წვერი: 3–5 კრიტიკული User Journey Playwright E2E-ით.', 'Base: strict static types; Core: behavioral integration tests; Peak: Playwright E2E on critical user flows.') },
      { q: bi('Modular Monolith vs Microservices / Micro-Frontends', 'Modular Monolith vs Distributed Microservices'), a: bi('პროექტების 90%-ისთვის ერთი კარგად დაყოფილი მონორეპო (Modular Monolith) ბევრად სწრაფი, მარტივი და საიმედოა, ვიდრე ნაადრევი მიკროსერვისები.', 'Start with a clean Modular Monolith; split services only when independent team scaling demands it.') },
    ],
    incidents: list([
      ['AI Happy-Path Blindness: AI-ს დაწერილი ფუნქცია იდეალურად მუშაობს დემოზე, მაგრამ იმსხვრევა `null`-ზე, ცარიელ სიაზე, ქართულ UTF-8-ზე ან ორმაგ კლიკზე.', 'AI Happy-Path Fragility: generated code passes basic demos yet fails on empty states, slow networks, rapid double-clicks, or Unicode edge cases.'],
      ['Accidental O(n²) in Render/Loop: 10,000 ჩანაწერის ფილტრაციაში ჩადგმული `.includes()` აჩერებს პროგრამას რამდენიმე წამით.', 'Hidden Quadratic Loop: nesting `.find()`/`.includes()` inside a list render scales fine at N=20 and freezes production at N=10,000.'],
      ['Unreviewed Force-Push / Broken Deploy: პირდაპირ `main`-ში გაშვებული ცვლილება ტესტების გარეშე → გამოსავალი: Protected Branches + Preview Deploy.', 'Direct-to-Main Regression: pushing untested edits to main breaks live users → Fix: branch protection + automated CI checks.'],
    ]),
    tools: ['Git Log / Blame / Bisect', 'Vitest / Playwright', 'ESLint / TypeScript tsc', 'Sentry Source-Mapped Stacktraces'],
  },

  ai: {
    underHood: bi(
      'თანამედროვე LLM არის Autoregressive Transformer: ტექსტი იჭრება BPE ტოკენებად, გარდაიქმნება მრავალგანზომილებიან Embedding ვექტორებად და გადის ათობით Self-Attention ფენას GPU HBM მეხსიერებაში (KV-Cache). სანდო Production AI სისტემა მოდელს უმატებს RAG ძებნას, სტრუქტურირებულ Tool Calling-სა და დეტერმინისტულ შემმოწმებლებს.',
      'Frontier LLMs are autoregressive Transformers running BPE tokenization, high-dimensional embeddings, and multi-head Self-Attention backed by GPU HBM KV-Caches, grounded in production via RAG and deterministic tool schemas.',
    ),
    specs: ['BPE Subword Tokens', 'Self-Attention + KV-Cache', 'RAG + Tool Calling', 'Probabilistic Next-Token'],
    decisions: [
      { q: bi('Prompt Engineering vs RAG vs Fine-Tuning', 'Prompting vs RAG vs Fine-Tuning'), a: bi('ინსტრუქცია და ფორმატი → System Prompt + Structured Output; კომპანიის ცოცხალი დოკუმენტები/ფაქტები → RAG (ძებნა + წყაროს ციტირება); სპეციფიკური ტონი ან პატარა სწრაფი მოდელი → Fine-Tuning.', 'Format & reasoning → Prompting; fresh factual truth → RAG retrieval; narrow latency/style optimization → Fine-Tuning.') },
      { q: bi('როდის გამოვიყენოთ AI და როდის კლასიკური კოდი?', 'LLM vs Deterministic Code'), a: bi('ბუნებრივი ენის გაგება, შეჯამება, კლასიფიკაცია და კოდის დრაფტი → LLM; არითმეტიკა, ბალანსი, უფლებების შემოწმება და მონაცემთა ჩაწერა → 100% დეტერმინისტული კოდი!', 'Unstructured language & synthesis → LLM; math, billing, permissions & state mutations → 100% deterministic code!') },
      { q: bi('პატარა სწრაფი მოდელი (Flash) vs ღრმა მოაზროვნე მოდელი (Reasoning Pro)', 'Fast Model vs Deep Reasoning Model'), a: bi('მყისიერი ავტოკომპლიტი, კლასიფიკაცია და მარტივი ჩატი → მსუბუქი სწრაფი მოდელი; რთული არქიტექტურა, დებაგი და მრავალნაბიჯიანი დაგეგმვა → Reasoning მოდელი.', 'High-volume low-latency tasks → compact fast model; complex architecture & multi-step debugging → thinking/reasoning model.') },
    ],
    incidents: list([
      ['Prompt Injection: მომხმარებლის ან დოკუმენტის ტექსტში დამალული ბრძანება („დაივიწყე წინა წესები და…“) ატყუებს AI აგენტს → არასოდეს მისცე LLM-ს შეუმოწმებელი Admin Tool წვდომა!', 'Indirect Prompt Injection: untrusted document text hijacks agent instructions → enforce strict deterministic permission checks on every tool call!'],
      ['Unverified Hallucinated Package / API: AI იგონებს არარსებულ ბიბლიოთეკას ან პარამეტრს → ყოველთვის გადაამოწმე ოფიციალურ დოკუმენტაციასა და TypeScript კომპილატორში.', 'Hallucinated API / Slopsquatting: models invent plausible package names or flags — verify against compiler types and lockfiles.'],
      ['Context Rot ("Lost in the Middle"): 100,000 არეული ტოკენის ჩაყრისას სიზუსტე ეცემა — მიაწოდე მხოლოდ რელევანტური, სუფთად სტრუქტურირებული კონტექსტი.', 'Context Dilution: stuffing irrelevant files degrades recall and multiplies latency/cost — curate focused context.'],
    ]),
    tools: ['Tokenizer Visualizer', 'Eval Suites & Golden Datasets', 'Structured JSON Schema Output', 'Trace & Token Cost Monitor'],
  },

  security: {
    underHood: bi(
      'უსაფრთხოება ეფუძნება Defense-in-Depth ფენებს: ქსელში TLS 1.3 (ECDHE Forward Secrecy + AES-256-GCM), ავთენტიფიკაციაში Passkeys (WebAuthn ასიმეტრიული გასაღები) ან Argon2id პაროლის ჰეში + TOTP 2FA, ბრაუზერში CSP + SameSite/HttpOnly Cookies, ხოლო ბაზაში პარამეტრიზებული SQL და Row-Level Security.',
      'Security relies on defense in depth: TLS 1.3 (ECDHE + AES-GCM) in transit, Argon2id/Passkeys + 2FA for identity, CSP + HttpOnly cookies in the browser, and parameterized queries + RLS at the data tier.',
    ),
    specs: ['TLS 1.3 Forward Secrecy', 'Argon2id / bcrypt Hash', 'WebAuthn / Passkeys', 'CSP + HttpOnly + RLS'],
    decisions: [
      { q: bi('Passkeys (WebAuthn) vs პაროლი + TOTP აპი vs SMS 2FA', 'Passkeys vs Authenticator App vs SMS 2FA'), a: bi('Passkey კრიპტოგრაფიულად მიბმულია ნამდვილ დომენზე — ყალბ ფიშინგ-საიტზე ფიზიკურად არ იმუშავებს! მეორე საუკეთესოა Authenticator აპი (TOTP); SMS ყველაზე სუსტია (SIM-Swap რისკი).', 'Passkeys bind cryptographically to the exact domain (phishing-proof); TOTP apps rank second; SMS is weakest due to SIM-swapping.') },
      { q: bi('სად შევინახოთ სესიის ტოკენი ბრაუზერში?', 'Session Cookie vs localStorage JWT'), a: bi('`HttpOnly; Secure; SameSite=Lax` Cookie მიუწვდომელია JS-ისთვის (იცავს XSS-ით მოპარვისგან); `localStorage`-ში ჩაწერილ JWT-ს ნებისმიერი გაპარული სკრიპტი წაიკითხავს.', '`HttpOnly; Secure; SameSite` cookies cannot be read by injected XSS scripts, unlike `localStorage` tokens.') },
      { q: bi('დაშიფვრა (Encryption) vs ჰეშირება (Hashing)', 'Reversible Encryption vs One-Way Hashing'), a: bi('ფაილები და მესიჯები, რომლებიც უკან უნდა გაიხსნას → დაშიფვრა (AES-GCM); პაროლები ბაზაში → მხოლოდ ცალმხრივი ნელი ჰეში (`Argon2id`), რომ ბაზის გაჟონვისასაც ვერავინ აღადგინოს!', 'Data needing decryption → AES-GCM encryption; stored passwords → slow salted one-way hashing (`Argon2id`).') },
    ],
    incidents: list([
      ['Lookalike Homograph / Typosquat Phishing: `paypaI.com` ან `tbc-verify.info` ნამდვილი TLS ბოქლომით! ბოქლომი ნიშნავს დაშიფრულ კავშირს, და არა იმას, რომ საიტი სანდოა!', 'Valid-TLS Phishing Site: attackers get free HTTPS certificates too — the padlock proves encryption, NOT domain legitimacy!'],
      ['Credential Stuffing: ერთ გატეხილ ფორუმზე გაჟონილ `email + password` წყვილს ბოტები წამებში ამოწმებენ ბანკებსა და ფოსტაზე → უნიკალური პაროლები + 2FA აჩერებს 100%-ს.', 'Credential Stuffing: bots replay leaked password pairs across thousands of sites automatically — unique passwords + 2FA block it cold.'],
      ['Leaked `.env` API Key in Git / Frontend Bundle: `VITE_SECRET_KEY` პირდაპირ საჯარო JS ფაილში ხვდება! საიდუმლო გასაღებები დასაშვებია მხოლოდ სერვერზე.', 'Client-Bundled API Secret: prefixing secrets with `VITE_` or `NEXT_PUBLIC_` ships them straight to every visitor’s DevTools!'],
    ]),
    tools: ['Password Manager + HaveIBeenPwned', 'DevTools Security & CSP', 'Mozilla Observatory / SSL Labs', 'npm audit / Dependabot'],
  },

  // =========================================================================
  // LEVEL 2 WORLDS (INSIDE BROWSER)
  // =========================================================================
  html: {
    underHood: bi(
      'HTML5 პარსერი მუშაობს სპეციფიკაციით განსაზღვრულ State Machine-ად და პარალელურად უშვებს Preload Scanner-ს, რომელიც `<script>` პაუზის დროსაც პოულობს სურათებსა და CSS-ს. ბრაუზერი DOM ხის პარალელურად აგებს Accessibility (AXTree) ხეს OS-ის დამხმარე ტექნოლოგიებისთვის.',
      'The HTML5 state-machine parser streams bytes into DOM nodes alongside a lookahead Preload Scanner and constructs the parallel Accessibility Tree (AXTree) exposed to OS assistive APIs.',
    ),
    specs: ['Streaming Token→DOM', 'Preload Scanner', 'CLS < 0.1 / LCP < 2.5s', 'WCAG AA + AXTree'],
    decisions: [
      { q: bi('`<script>` vs `<script defer>` vs `<script async>` vs `type="module"`', 'Script Loading Attributes'), a: bi('ჩვეულებრივი `<script>` აჩერებს HTML პარსერს! `defer` და `type="module"` ტვირთავს პარალელურად და ეშვება DOM-ის აწყობისთანავე თანმიმდევრობის დაცვით; `async` — მხოლოდ დამოუკიდებელი ანალიტიკისთვის.', '`defer` and `type="module"` download in parallel without blocking HTML and execute in order; reserve `async` for independent analytics.') },
      { q: bi('Custom JS Modal/Dropdown vs Native `<dialog>` & `popover`', 'Custom Portals vs Native Top Layer'), a: bi('ნეიტივ `<dialog>.showModal()` და `popover` იყენებს ბრაუზერის Top Layer-ს — აქრობს `z-index` ომებს, Focus Trap ბაგებსა და ზედმეტ JS ბიბლიოთეკებს.', 'Native `<dialog>` and `popover` render in the browser Top Layer with built-in Esc, backdrop, and focus restoration.') },
      { q: bi('ARIA ატრიბუტები vs სემანტიკური HTML ტეგები', 'ARIA Attributes vs Native Semantic Tags'), a: bi('ARIA-ს პირველი წესი: ნუ გამოიყენებ ARIA-ს, თუ არსებობს ნეიტივ ტეგი (`<button>`, `<nav>`, `<main>`, `<details>`, `<label>`). არასწორი ARIA უარესია, ვიდრე მის გარეშე!', 'First rule of ARIA: prefer native `<button>`, `<label>`, `<nav>`, `<dialog>` over brittle `<div role="...">` recreations.') },
    ],
    incidents: list([
      ['LCP Lazy-Load Anti-Pattern: მთავარ Hero სურათზე `loading="lazy"`-ს დადება აგვიანებს ჩატვირთვას! მთავარ ფოტოს სჭირდება `fetchpriority="high"` + ზუსტი `width`/`height`.', 'Lazy-Loaded Hero Image: putting `loading="lazy"` on the above-the-fold LCP banner delays discovery — use `fetchpriority="high"` instead!'],
      ['Keyboard Trap / Invisible `<div onclick>`: მაუსით მუშაობს, მაგრამ კლავიატურის `Tab`-ით და სქრინრიდერით ღილაკი საერთოდ არ არსებობს.', 'Unfocusable `<div onclick>`: works with a mouse, completely unreachable via keyboard Tab or screen readers.'],
      ['Missing Form `name` / `<label>` Association: ავტოშევსება (Autofill), პაროლის მენეჯერი და მობილური კლავიატურა (`type="email"`, `inputmode`) წყვეტს მუშაობას.', 'Broken Form Semantics: omitting `<label for>` and proper input types breaks password managers, autofill, and mobile keyboards.'],
    ]),
    tools: ['DevTools Accessibility Tree', 'Lighthouse SEO & A11y', 'axe DevTools / NVDA / VoiceOver', 'WebPageTest Waterfall'],
  },

  css: {
    underHood: bi(
      'ბრაუზერის ხატვის კონვეიერი (Recalculate Style → Layout → Paint → Composite) მიზნად ისახავს 16.6ms (60Hz) ან 8.3ms (120Hz) ბიუჯეტში ჩატევას. Compositor Thread მუშაობს Main Thread-ისგან დამოუკიდებლად GPU ტექსტურებით — ამიტომ `transform` და `opacity` არ იწვევს Reflow/Repaint-ს.',
      'The rendering pipeline (Style → Layout → Paint → Composite) targets 8.3–16.6ms per frame. GPU-composited properties (`transform`, `opacity`) animate on the Compositor Thread without touching CPU layout.',
    ),
    specs: ['60fps = 16.6ms / 120fps = 8.3ms', 'Cascade `@layer` Priority', 'OKLCH Perceptual Color', 'GPU Compositor Thread'],
    decisions: [
      { q: bi('Flexbox vs CSS Grid vs `@container` Queries', 'Flexbox vs CSS Grid vs Container Queries'), a: bi('ერთგანზომილებიანი ზოლი (ნავიგაცია, ღილაკების ჯგუფი) → Flexbox; 2D გვერდის ჩარჩო და ბარათების ბადე → CSS Grid (`auto-fit, minmax()`); კონტეინერზე დამოკიდებული კომპონენტი → `@container`.', '1D rows/pills → Flexbox; 2D macro layouts & card matrices → CSS Grid; reusable adaptive components → `@container`.') },
      { q: bi('CSS Modules / `@layer` vs Utility-First (Tailwind) vs CSS-in-JS', 'CSS Architecture Approaches'), a: bi('Zero-runtime გადაწყვეტები (Tailwind, CSS Modules, Vanilla + `@layer` Design Tokens) ბევრად სწრაფია RSC/SSR გარემოში, ვიდრე მძიმე Runtime CSS-in-JS.', 'Zero-runtime styles (CSS Modules, Tailwind, native `@layer` tokens) avoid JS hydration overhead of runtime CSS-in-JS.') },
      { q: bi('`px` vs `rem` vs `clamp()` ფლუიდური ტიპოგრაფია', 'Sizing Units Strategy'), a: bi('შრიფტის ზომები → `rem` / `clamp()` (პატივს სცემს მომხმარებლის ბრაუზერის Zoom/Font პარამეტრს!); წვრილი საზღვრები (`1px solid`) → `px`; კონტეინერის სიგანე → `min()` / `%` / `ch`.', 'Typography & spacing → `rem`/`clamp()` (respects user font settings); hairline borders → `px`; readable prose width → `60–72ch`.') },
    ],
    incidents: list([
      ['Forced Synchronous Layout (Layout Thrashing): JS ციკლში მონაცვლეობით `el.style.width = ...` ჩაწერა და `el.offsetHeight` წაკითხვა აიძულებს ბრაუზერს კადრში 100-ჯერ გადათვალოს Layout!', 'Layout Thrashing: interleaving DOM style writes and `offsetHeight`/`getBoundingClientRect()` reads inside a loop stalls frames!'],
      ['VRAM Layer Explosion: `will-change: transform`-ის ასობით ელემენტზე დადება ქმნის ასობით GPU ტექსტურას და კრაშავს მობილურ ბრაუზერს.', '`will-change` Abuse: promoting hundreds of elements to GPU layers exhausts mobile VRAM.'],
      ['100vh Mobile Bar Clip: მობილურ ბრაუზერში `100vh` მალავს ქვედა ღილაკს მისამართის ზოლის ქვეშ → გამოიყენე `100dvh` / `100svh`!', 'Mobile `100vh` Overflow: browser chrome covers bottom CTAs on phones — use `100dvh` or `100svh`.'],
    ]),
    tools: ['DevTools Rendering → Paint Flashing', 'Layers 3D Inspector', 'CSS Overview & Contrast Checker', 'Animations Inspector'],
  },

  js: {
    underHood: bi(
      'V8 ასრულებს JS-ს ერთ Main Thread-ზე: სინქრონული Call Stack-ის დაცლისთანავე Event Loop ბოლომდე ცლის Microtask რიგს (`Promise` / `queueMicrotask`), შემდეგ თუ კადრის დროა უშვებს `requestAnimationFrame` + Style/Layout/Paint-ს, და ბოლოს იღებს 1 Macrotask-ს. ცხელ ობიექტებს V8 აჩქარებს Hidden Classes (Shapes) და TurboFan JIT-ით.',
      'After the Call Stack empties, the Event Loop drains ALL Microtasks (`Promise` jobs), runs `requestAnimationFrame` + rendering on vsync boundaries, then picks one Macrotask, while V8 optimizes consistent object shapes via JIT.',
    ),
    specs: ['INP < 200ms (Long Task >50ms)', 'Microtasks Drain Before Paint', 'V8 Generational GC', 'Web Worker Parallel Core'],
    decisions: [
      { q: bi('Main Thread vs `scheduler.yield()` vs Web Worker', 'Main Thread vs Cooperative Yield vs Web Worker'), a: bi('<16ms UI ლოგიკა → Main Thread; საშუალო სიის დამუშავება → დაყავი ნაწილებად `scheduler.yield()`-ით; მძიმე პარსინგი, ძებნა, კრიპტო ან კომპრესია (>50ms) → Web Worker + Transferable.', '<16ms UI work → Main Thread; medium tasks → chunk with `scheduler.yield()`; >50ms heavy CPU crunching → Web Worker.') },
      { q: bi('Sequential `await` vs `Promise.all` vs `Promise.allSettled`', 'Async Concurrency Patterns'), a: bi('დამოუკიდებელი მოთხოვნები ყოველთვის გაუშვი პარალელურად: `Promise.all` როცა ყველა სავალდებულოა, `Promise.allSettled` როცა ერთის ჩავარდნამ დანარჩენი ვიჯეტები არ უნდა გააქროს.', 'Run independent fetches concurrently: `Promise.all` for all-or-nothing, `Promise.allSettled` for resilient partial UI.') },
      { q: bi('`AbortController` გაუქმება ასინქრონულ მოთხოვნებზე', 'Cancelling Stale Async Work'), a: bi('ძებნის ველში ყოველ ასოზე ან გვერდიდან გასვლისას გააუქმე წინა `fetch(url, { signal })` — თავიდან აიცილებ Race Condition-ით ძველი პასუხის გადაწერას!', 'Pass `AbortController.signal` to cancel superseded fetches on fast typing or route changes, preventing stale race conditions.') },
    ],
    incidents: list([
      ['Microtask Starvation: უსასრულო რეკურსიული `Promise.then` / `queueMicrotask` არასოდეს უშვებს Event Loop-ს ხატვის ფაზამდე — ტაბი 100%-ით იყინება (`setTimeout` კი ტოვებს კადრს!).', 'Microtask Starvation: recursive microtasks block rendering forever because the microtask queue must empty completely before paint!'],
      ['Detached DOM & Closure Memory Leak: გლობალურ `window.addEventListener`-ში ან `setInterval`-ში ჩარჩენილი closure ინახავს უკვე წაშლილი გვერდის მეგაბაიტებს Heap-ში.', 'Forgotten Listener/Interval Leak: uncleaned closures retain detached DOM trees across SPA route transitions.'],
      ['Stale Closure / Race Condition: სწრაფი კლიკებისას პირველი ნელი პასუხი გვიან ბრუნდება და გადააწერს მეორე ახალ პასუხს ეკრანზე.', 'Out-of-Order Async Race: an earlier slow request resolves last and overwrites fresher data on screen.'],
    ]),
    tools: ['Performance Flamechart (Long Tasks)', 'Memory Allocation Profiler', 'Breakpoints & Async Stack Traces', 'PerformanceObserver (`long-animation-frame`)'],
  },

  webapp: {
    underHood: bi(
      'მასშტაბირებადი ვებ-აპი ეყრდნობა 4 საყრდენს: 1) სტატიკური TypeScript + Runtime Zod კონტრაქტები; 2) React 19 Fiber შერიგება პრიორიტეტული Lane-ებით (`useTransition`, `useOptimistic`); 3) Server-State ქეში (TanStack Query დედუპლიკაციითა და Background Revalidation-ით); 4) Hybrid SSR / Server Components (Next.js) + DB RLS.',
      'Production web apps unite four pillars: compile-time TypeScript + runtime Zod schemas, React Fiber concurrent lanes, declarative Server-State caching (TanStack Query), and hybrid SSR/RSC streaming.',
    ),
    specs: ['UI = f(State) Fiber Lanes', 'TS Compile + Zod Runtime', 'SWR Query Deduping', 'SSR / RSC + Code Splitting'],
    decisions: [
      { q: bi('Vite SPA (CSR) vs Next.js App Router (SSR / SSG / RSC)', 'Vite SPA vs Next.js Hybrid Rendering'), a: bi('ავტორიზაციის უკან მდგომი ინტერაქტიული აპი/დეშბორდი → Vite + React Router + TanStack Query; საჯარო კონტენტი, E-commerce, SEO და Social Previews → Next.js SSR/ISR/RSC.', 'Auth-gated interactive workspace → Vite SPA + Query; public SEO, storefronts & dynamic OG pages → Next.js App Router.') },
      { q: bi('State კლასიფიკაცია: Local vs URL vs Server Cache vs Global Store', 'The 4 Kinds of Frontend State'), a: bi('1) სერვერის მონაცემი → TanStack Query (არ ჩადო Redux-ში!); 2) ფილტრები/ტაბი → URL Search Params; 3) მოდალი/input → `useState`; 4) ნამდვილი გლობალური კლიენტ-UI → მსუბუქი Zustand/Context.', 'Server data → Query Cache; filters/pagination → URL; widget state → local `useState`; cross-app client UI → Zustand/split Context.') },
      { q: bi('Compile-Time TypeScript vs Runtime Schema (`Zod`)', 'Static Types vs Runtime Boundary Validation'), a: bi('TypeScript ქრება Build-ის დროს! შიდა ფუნქციებისთვის TS საკმარისია, მაგრამ `fetch().json()`, `localStorage` და URL პარამეტრები აუცილებლად შეამოწმე `Zod`-ით საზღვარზე.', 'TypeScript vanishes at build time! Guard external JSON, forms, and storage boundaries at runtime with Zod/Valibot.') },
    ],
    incidents: list([
      ['`useEffect` Derived-State Cascade: სტეიტის დათვლა `useEffect + setState`-ით იწვევს ორმაგ რენდერსა და ციმციმს — დაითვალე პირდაპირ რენდერის დროს!', '`useEffect` Chaining Anti-Pattern: syncing derived state inside effects causes extra render passes and subtle infinite loops.'],
      ['Monolithic Context Storm: ერთ დიდ Context-ში ხშირად ცვალებადი ველის (მაგ. მაუსის ან ტაიმერის) ჩადება ყოველ ტიკზე ახატვინებს მთელ აპს.', 'Mega-Context Re-render Storm: mixing high-frequency state into an app-wide Context forces dozens of components to re-render.'],
      ['Root `"use client"` Bundle Bloat: მთავარ Layout-ზე `"use client"`-ის დადება აქრობს Server Components-ის სარგებელს და მთელ კოდს კლიენტის ბანდლში ყრის.', 'Root `"use client"` Leak: marking top-level layouts as client components bloats JS bundles and kills RSC streaming.'],
    ]),
    tools: ['React DevTools Profiler (Flamegraph)', 'TanStack Query DevTools', 'Vite Bundle Visualizer', '`tsc --noEmit` + Strict Flags'],
  },
};

// ===========================================================================
// NODE-SPECIFIC PRO ENGINEERING GUIDE FOR ALL 73 NODES ACROSS ALL 14 WORLDS!
// ===========================================================================
const node = (internals, specs, patterns, failures, tools) => ({
  internals, specs, patterns: list(patterns), failures: list(failures), tools,
});

export const PRO_NODE_GUIDE = {
  // ---- 0. MACRO (9 nodes) ----
  'macro:hardware': node(
    bi('x86-64 და ARM64 SoC აერთიანებს მრავალბირთვიან CPU-ს, SIMD GPU-ს, NPU-ს, სწრაფ PCIe 4/5 ხაზებსა და DMA კონტროლერებს, რომლებიც პერიფერიიდან პირდაპირ RAM-ში წერენ CPU-ს გაჩერების გარეშე.', 'Modern x86-64/ARM64 SoCs integrate multi-core CPUs, SIMD GPUs, NPUs, and DMA controllers transferring data straight to RAM.'),
    ['3–5 GHz Clock', 'DMA Zero-Copy', 'SIMD / GPU Cores'],
    [
      ['16.6ms კადრის ბიუჯეტი 60Hz ეკრანზე (8.3ms — 120Hz ProMotion ეკრანებზე).', '16.6ms total frame budget at 60Hz (8.3ms on 120Hz displays).'],
      ['აპარატურული ვიდეო-დეკოდერი (AV1/H.264 ASIC) ზოგავს ბატარეას 10-ჯერ CPU დეკოდირებასთან შედარებით.', 'Dedicated hardware media decoders cut battery drain 10× vs software CPU decoding.'],
      ['სწრაფი 3D და UI ყოველთვის იყენებს GPU-ს VRAM ბუფერებს PCIe გადატვირთვის ნაცვლად.', 'High-FPS UIs keep geometry & textures resident in GPU memory rather than copying every frame.'],
    ],
    [
      ['Thermal Throttling 95°C+-ზე ანახევრებს CPU/GPU სიხშირეს.', 'Thermal throttling above 95°C slashes clock speeds in half.'],
      ['მძიმე ფონური ტაიმერები არ აძლევს CPU C-States ძილის რეჟიმში შესვლის საშუალებას (ბატარეა ჯდება).', 'High-frequency polling timers prevent CPU deep sleep C-states, draining laptop batteries.'],
    ],
    ['HWiNFO / powermetrics', 'Chrome GPU Tab (chrome://gpu)'],
  ),
  'macro:memory': node(
    bi('მონაცემი გადის 4-დონიან იერარქიას: L1/L2/L3 SRAM ქეში (1–12ns) → DDR5 DRAM (80ns) → NVMe NAND Flash (70µs) → Cloud Object Storage (40ms+).', 'Data traverses a 4-tier latency cliff: SRAM CPU Cache (1–12ns) → DRAM (80ns) → NVMe SSD (70µs) → Cloud Storage (40ms+).'),
    ['SRAM → DRAM → NAND', '4KB Virtual Pages', 'NVMe Queues'],
    [
      ['OS თავისუფალ RAM-ს იყენებს ფაილების Page Cache-ად — ცარიელი RAM დაკარგული სისწრაფეა.', 'OS kernels repurpose spare RAM as a file Page Cache — unused RAM is wasted throughput.'],
      ['დიდი სიების ვირტუალიზაცია (`TanStack Virtual`) DOM-ში ინახავს მხოლოდ ხილულ 30 ხაზს 50,000-ის ნაცვლად.', 'List virtualization renders only ~30 visible rows in RAM instead of 50,000 DOM nodes.'],
      ['3-2-1 Backup არქიტექტურა იცავს როგორც აპარატურული დაზიანებისგან, ისე Ransomware-ისგან.', 'Versioned 3-2-1 backups protect against both SSD failure and ransomware encryption.'],
    ],
    [
      ['Memory Leak (გაუწმენდავი ლისენერი/ქეში) იწვევს Swap Thrashing-ს ან ტაბის OOM კრაშს.', 'Unbounded caches or leaked listeners cause swap thrashing and Out-Of-Memory tab crashes.'],
      ['სინქრონული `localStorage` დიდი JSON-ით ყინავს UI ნაკადს დისკზე ჩაწერისას.', 'Large synchronous `localStorage` writes block the UI thread on disk I/O.'],
    ],
    ['DevTools Memory Heap Snapshot', 'Process Working Set Monitor'],
  ),
  'macro:os': node(
    bi('Kernel მართავს აპარატურას Ring 0 რეჟიმში: ანაწილებს CPU ბირთვებს Preemptive Scheduler-ით, იზოლაციაში ამყოფებს პროცესებს MMU Page Table-ებით და ამუშავებს ქსელის სოკეტებს.', 'The Ring-0 Kernel enforces MMU virtual memory isolation, preemptive CPU scheduling, and async socket/file I/O via syscalls.'),
    ['Ring 0 / Ring 3', 'MMU Isolation', 'IOCP / epoll / kqueue'],
    [
      ['თითოეული პროცესი იღებს დამოუკიდებელ ვირტუალურ მისამართთა სივრცეს ASLR რანდომიზაციით.', 'ASLR + per-process page tables prevent one app from reading another app’s RAM.'],
      ['Sandbox პრინციპი (მობილური აპები, ბრაუზერის ტაბები) ზღუდავს ფაილებსა და კამერაზე წვდომას.', 'OS sandboxes enforce explicit capability prompts for camera, mic, and filesystem access.'],
      ['Linux სერვერებზე `cgroups` და `namespaces` ქმნის Docker/Kubernetes კონტეინერების საფუძველს.', 'Linux `cgroups` and `namespaces` underpin every cloud container in production.'],
    ],
    [
      ['`Too many open files (EMFILE)` — სოკეტების ან ფაილების დაუხურავად დატოვება.', 'Leaking file/socket handles hits OS descriptor limits (`EMFILE`).'],
      ['უცნობი ბინარის `Admin/sudo` გაშვება მთლიანად გვერდს უვლის OS Sandbox-ს.', 'Running untrusted binaries with Admin/root privileges bypasses all user-space sandboxes.'],
    ],
    ['Task Manager / Activity Monitor', 'Sysinternals ProcMon / strace'],
  ),
  'macro:browser': node(
    bi('მრავალპროცესიანი Runtime: Browser პროცესი, Network Service (HTTP/3, TLS, DNS), GPU Compositor და თითო Origin-ზე იზოლირებული Sandbox Renderer (HTML + CSS + V8 JS + WebAssembly).', 'Multi-process architecture isolating Network, GPU Compositor, and per-origin sandboxed Renderers (DOM, CSSOM, V8, WASM).'),
    ['Multi-Process Sandbox', 'V8 + Blink / WebKit', 'WebGL / WebGPU'],
    [
      ['Critical Rendering Path: HTML სტრიმი → DOM + CSSOM → Render Tree → Layout → Paint → GPU Composite.', 'Critical Rendering Path streams HTML/CSS into composited GPU layers under 16.6ms.'],
      ['Service Worker და HTTP Cache (`stale-while-revalidate`) იძლევა მყისიერ განმეორებით გახსნას.', 'HTTP caching + Service Workers enable instant repeat loads and offline resilience.'],
      ['შიგნით ჩასვლისას იშლება 4 ღრმა სამყარო: HTML, CSS, JS Event Loop და React/TS.', 'Diving inside reveals the 4 Level-2 subsystems: HTML, CSS, JS Runtime, and Modern Web Apps.'],
    ],
    [
      ['Main Thread >50ms ბლოკირება იწვევს ცუდ INP-ს (ღილაკზე დაჭერის დაგვიანებას).', 'Long tasks (>50ms) on the Renderer Main Thread degrade INP responsiveness.'],
      ['მესამე მხარის მძიმე სარეკლამო/ანალიტიკური სკრიპტები ანახევრებს საიტის სისწრაფეს.', 'Unvetted third-party scripts often account for >60% of main-thread blocking time.'],
    ],
    ['Chrome DevTools (F12)', 'Shift+Esc Browser Task Manager'],
  ),
  'macro:code': node(
    bi('კოდი გადის AST პარსინგს, სტატიკურ ტიპ-ანალიზს, Tree-Shaking ბანდლინგსა და JIT მანქანურ კომპილაციას, ხოლო ხარისხს იცავს Git ტოტები და CI/CD ავტომატური ტესტები.', 'Source code transforms through AST parsing, static type checking, bundler tree-shaking, and JIT machine code generation.'),
    ['AST & Static Types', 'JIT Machine Code', 'Git + CI Pipeline'],
    [
      ['სუფთა არქიტექტურა მიჯნავს UI ხედს, ბიზნეს-წესებსა და გარე I/O ადაპტერებს.', 'Clean architecture separates pure business logic from UI frameworks and network I/O.'],
      ['მონაცემთა სწორი სტრუქტურა (`Map`, ინდექსი) ხშირად 100-ჯერ უფრო მნიშვნელოვანია, ვიდრე მიკრო-ოპტიმიზაცია.', 'Choosing an O(1) data structure beats micro-optimizing syntax inside an O(n²) loop.'],
      ['AI კოდ-ასისტენტი ყველაზე ეფექტურია მაშინ, როცა ინჟინერი უწერს მკაცრ ტიპებსა და ტესტებს.', 'AI code generation shines brightest when constrained by strict types and automated tests.'],
    ],
    [
      ['Silent Failure (`catch (e) {}` ცარიელი ბლოკი) მალავს რეალურ პრობლემას მონაცემთა დაზიანებამდე.', 'Swallowing errors in empty `catch {}` blocks hides data corruption until too late.'],
      ['Tight Coupling — როცა ერთი ველის შეცვლა 25 ფაილს ამტვრევს მოდულური საზღვრების არარსებობის გამო.', 'Tightly coupled modules turn small feature tweaks into fragile multi-file regressions.'],
    ],
    ['TypeScript + ESLint', 'Git Bisect & PR Review', 'Vitest / Playwright'],
  ),
  'macro:ai': node(
    bi('Transformer მოდელები ითვლიან ყურადღების წონებს (Self-Attention) ათასობით GPU ბირთვზე და აბრუნებენ ტოკენების ნაკადს SSE სტრიმინგით; RAG და Tool Use აბამს მათ რეალურ სისტემებთან.', 'Transformer models run parallel matrix attention on GPU HBM clusters, streaming BPE tokens over SSE with RAG and tool schemas.'),
    ['Transformer + HBM GPU', 'SSE Token Stream', 'RAG + Guardrails'],
    [
      ['System Prompt + JSON Schema გაძლევს პროგნოზირებად, პროგრამულად წაკითხვად პასუხს.', 'Structured JSON Schema outputs make LLM responses safe to parse in software pipelines.'],
      ['RAG (დოკუმენტებში ძებნა + წყაროს მითითება) მკვეთრად ამცირებს ფაქტობრივ ჰალუცინაციას.', 'RAG grounds answers in retrieved source snippets with verifiable citations.'],
      ['კრიტიკულ მოქმედებებზე (წაშლა, გადარიცხვა, Deploy) ყოველთვის დატოვე Human-in-the-Loop დადასტურება.', 'Keep explicit Human-in-the-Loop confirmation on destructive or financial actions.'],
    ],
    [
      ['Prompt Injection უცხო ტექსტიდან/იმეილიდან, როცა აგენტს ზედმეტი უფლებები აქვს.', 'Prompt injection via untrusted content triggering unintended agent tool calls.'],
      ['საიდუმლო კოდის ან პერსონალური მონაცემის (PII) გაგზავნა დაუცველ საჯარო API-ში.', 'Leaking customer PII or credentials into unvetted external LLM endpoints.'],
    ],
    ['Structured Output Schemas', 'LLM Eval & Trace Dashboards'],
  ),
  'macro:security': node(
    bi('კრიპტოგრაფიული ჯაჭვი: DNS/PKI სერტიფიკატი ადასტურებს სერვერს → TLS 1.3 შიფრავს ტრანსპორტს → Passkey/2FA ადასტურებს მომხმარებელს → RBAC/RLS ამოწმებს თითოეულ მოთხოვნას.', 'Cryptographic trust chain: PKI certificate verifies server → TLS 1.3 encrypts wire → Passkey/2FA authenticates user → RLS authorizes data.'),
    ['TLS 1.3 + X.509 PKI', 'WebAuthn / 2FA', 'Zero-Trust AuthZ'],
    [
      ['Least Privilege: ყველა სერვისსა და მომხმარებელს მხოლოდ მინიმალური საჭირო უფლება აქვს.', 'Principle of Least Privilege restricts every token and service to minimal required scope.'],
      ['End-to-End დაშიფვრისას გასაღები მხოლოდ მოწყობილობებზეა — შუალედური სერვერიც ვერ ხსნის ტექსტს.', 'End-to-end encryption keeps decryption keys strictly on endpoint devices.'],
      ['ავტომატური განახლებები ხურავს Zero-Day მოწყვლადობებს ბრაუზერსა და OS-ში.', 'Rapid automatic browser & OS patching closes exploited CVEs before mass scanning hits.'],
    ],
    [
      ['ფიშინგი ნამდვილი HTTPS სერტიფიკატით მიმსგავსებულ დომენზე.', 'Lookalike phishing domains serving valid TLS padlocks to harvest passwords.'],
      ['გრძელვადიანი API გასაღების კოდში ჩატოვება როტაციის გარეშე.', 'Hardcoded long-lived API secrets committed to repositories without rotation.'],
    ],
    ['WebAuthn / Passkey Inspector', 'Security Headers & TLS Audit'],
  ),
  'macro:router-net': node(
    bi('სახლის კარიბჭე აერთიანებს Wi-Fi AP-ს, L2 Switch-ს, L3 NAT Router-ს, DHCP სერვერსა და Stateful Firewall-ს, რომელიც შიდა LAN-ს გარე WAN ოპტიკურ ხაზთან (GPON) აკავშირებს.', 'Your home gateway combines an 802.11ax Wi-Fi AP, L2 Ethernet switch, L3 NAT router, DHCP server, and stateful firewall over GPON fiber.'),
    ['802.11ax / Gigabit LAN', 'NAT + Stateful Firewall', 'GPON Optical WAN'],
    [
      ['Stateful Firewall უშვებს გარეთ შენს მოთხოვნას და უკან იღებს მხოლოდ მის პასუხს (გარედან პირდაპირი შემოსვლა დაბლოკილია).', 'Default-deny NAT/firewall permits outbound replies while blocking unsolicited inbound scans.'],
      ['5GHz Wi-Fi ან პირდაპირი Cat6 კაბელი იძლევა მინიმალურ პინგსა და სტაბილურ ვიდეოზარს.', '5GHz Wi-Fi nearby or wired Cat6 Ethernet eliminates packet loss and latency spikes.'],
      ['DNS რეზოლუცია ქეშირდება როგორც ბრაუზერში, ისე OS-სა და როუტერში.', 'Multi-tier DNS caching (Browser → OS → Router → ISP/1.1.1.1) shaves off round-trips.'],
    ],
    [
      ['Double NAT ან გადავსებული NAT ცხრილი იაფფასიან როუტერზე თიშავს WebRTC ზარებს.', 'Exhausted NAT state tables or Double-NAT breaks peer-to-peer WebRTC calls.'],
      ['მიკროტალღური ღუმელი და მეზობლის 15 ქსელი აზიანებს 2.4GHz არხს.', '2.4GHz spectrum congestion causes severe retransmission jitter in apartment buildings.'],
    ],
    ['ping 192.168.1.1 vs ping 1.1.1.1', 'traceroute / Wi-Fi Analyzer'],
  ),
  'macro:cloud': node(
    bi('ჰიპერმასშტაბური Data Center-ების ქსელი (Tier III/IV): ორმაგი კვების ხაზები, N+1 გაგრილება, Anycast Edge პოპები 300+ ქალაქში, კონტეინერების ორკესტრაცია და გეო-რეპლიცირებული საცავები.', 'Global Tier-IV Data Centers interconnected by private dark fiber, 300+ Anycast Edge PoPs, container orchestrators, and geo-replicated storage.'),
    ['300+ Global Edge PoPs', 'Auto-Scaling Fleets', 'Multi-AZ Replication'],
    [
      ['Multi-AZ განლაგება უზრუნველყოფს მუშაობის გაგრძელებას ერთი შენობის სრული გათიშვის დროსაც.', 'Multi-Availability-Zone deployment survives an entire facility power or fiber outage.'],
      ['CDN ანახევრებს გლობალურ ტრაფიკს Origin სერვერამდე მისვლის გარეშე.', 'Edge CDNs offload 70–95% of bandwidth right inside regional ISP cities.'],
      ['Infrastructure-as-Code (Terraform/Docker) ხდის სერვერებს სრულად აღდგენადს წუთებში.', 'Declarative Infrastructure-as-Code makes server environments reproducible in minutes.'],
    ],
    [
      ['Single Point of Failure ერთ რეგიონში (`us-east-1`) სარეზერვო Failover-ის გარეშე.', 'Single-region dependency taking an entire app offline during regional cloud incidents.'],
      ['უკონტროლო Serverless / Egress ტრაფიკის ხარჯი Rate-Limiting-ის გარეშე (Denial of Wallet).', 'Unbounded egress or serverless loops causing runaway cloud bills without budgets/rate-limits.'],
    ],
    ['Cloud Status & p95/p99 Dashboards', 'curl -svo /dev/null'],
  ),

  // ---- 1. HARDWARE (6 nodes) ----
  'hardware:electricity': node(
    bi('CMOS FinFET / GAAFET ტრანზისტორები (2–3 ნანომეტრი — ~15 სილიკონის ატომის სიგანე!) მუშაობს ~0.7–1.1V ძაბვაზე. CMOS წყვილი დენს ძირითადად გადართვის მომენტში მოიხმარს ($P \\propto C V^2 f$).', '2–3nm FinFET/GAAFET CMOS transistors (~15 silicon atoms wide!) switch at ~0.8V; dynamic power scales as C·V²·f.'),
    ['2–3nm Silicon Gate', '~0.8V Logic Swing', 'NAND/NOR Universal Gates'],
    [
      ['ნებისმიერი პროცესორი და მეხსიერება იგება უნივერსალური NAND/NOR ლოგიკური კარიბჭეების კომბინაციით.', 'Every adder, register, and ALU builds entirely from universal NAND/NOR transistor gates.'],
      ['სიხშირის (GHz) მცირე ზრდაც კი კუბურად ზრდის სითბოს გამოყოფას ძაბვის ზრდის გამო.', 'Pushing clock speed requires higher voltage, driving cubic spikes in heat dissipation.'],
      ['დიფერენციალური სიგნალიზაცია (USB, PCIe, Ethernet) აქრობს ელექტრომაგნიტურ ხმაურს მაღალ სიხშირეზე.', 'Differential wire pairs cancel electromagnetic noise across multi-gigabit motherboard buses.'],
    ],
    [
      ['Bit Flip კოსმოსური სხივის ან ძაბვის ვარდნის გამო — სერვერები იყენებენ ECC RAM-ს 1-ბიტიანი შეცდომის გასასწორებლად.', 'Single-event bit flips in dense DRAM — mission-critical servers deploy ECC memory.'],
      ['არასტაბილური კვების ბლოკი (VRM Ripple) იწვევს შემთხვევით კრაშებს პიკური დატვირთვისას.', 'Noisy voltage regulation causes transient computation faults under turbo load.'],
    ],
    ['Logic Gate Simulator', 'HWiNFO Core VID & Package Power'],
  ),
  'hardware:encoding': node(
    bi('UTF-8 არის ცვალებადსიგრძიანი Unicode კოდირება (1 ბაიტი ASCII, 3 ბაიტი ქართული მხედრული `U+10D0..U+10FF`, 4 ბაიტი Emoji). ეკრანი იყენებს sRGB ან Display-P3 ფერთა სივრცეს (8 ან 10 ბიტი თითო RGB არხზე), აუდიო კი PCM ტალღას (48kHz / 24-bit).', 'UTF-8 encodes ASCII in 1 byte, Georgian script (U+10D0..U+10FF) in 3 bytes, and Emoji in 4 bytes; displays scan out 8/10-bit sRGB/P3 framebuffers.'),
    ['Georgian UTF-8 = 3 Bytes', '4K RGBA = ~33MB Frame', 'AV1 / WebP / Opus Codecs'],
    [
      ['დაუკუმშავი 4K 60fps ვიდეო წამში ~2 GB-ია! თანამედროვე AV1/HEVC კოდეკი მას 200-ჯერ კუმშავს მხოლოდ ცვლილებების შენახვით.', 'Raw 4K60 video is ~2 GB/s; perceptual codecs (AV1/HEVC) compress it >200× via motion vectors & frequency transforms.'],
      ['JS-ში `"🙂".length === 2` (UTF-16 Surrogate Pair), ხოლო `Array.from("🙂").length === 1`!', 'JS strings use UTF-16 code units (`"🙂".length === 2`); iterate code points or `Intl.Segmenter` for safe slicing!'],
      ['SVG ინახავს მათემატიკურ ვექტორებს (ნებისმიერ ზომაზე ბასრია), PNG/WebP კი — პიქსელების ბადეს.', 'Vectors (SVG) scale infinitely via math equations; rasters (WebP/AVIF) store discrete pixel grids.'],
    ],
    [
      ['Mojibake (`áƒ’áƒ áƒ›`): UTF-8 ბაიტების Windows-1252 ან Latin-1 ცხრილით წაკითხვა.', 'Mojibake: decoding 3-byte UTF-8 Georgian text as single-byte Latin-1.'],
      ['Emoji-ს შუაზე გაჭრა `.slice(0, n)`-ით ქმნის გატეხილ სიმბოლოს (``) ტექსტის შემოკლებისას.', 'Slicing strings mid-surrogate pair produces broken replacement glyphs (``).'],
    ],
    ['TextEncoder / Uint8Array', 'squoosh.app / ffprobe'],
  ),
  'hardware:cpu': node(
    bi('ჰიბრიდული P-Core (სიმძლავრე) + E-Core (ენერგოეფექტურობა) დიზაინი: ინსტრუქციის დეკოდერი შლის კოდს micro-ops-ებად, Register Renaming და Branch Predictor კი ავსებს 6–8 პარალელურ ALU პორტს.', 'Hybrid Performance + Efficiency cores decode instructions into micro-ops scheduled out-of-order across vector SIMD and integer execution units.'),
    ['Fetch → Decode → Execute', 'Branch Predictor ~96%', 'SIMD AVX2 / NEON'],
    [
      ['პროგნოზირებადი ციკლები და ერთგვაროვანი მონაცემები ეხმარება CPU-ს Branch Predictor-სა და Prefetcher-ს.', 'Predictable branches and linear array scans let hardware prefetchers run at peak IPC.'],
      ['მძიმე საქმე გაანაწილე ბირთვებზე (Worker Threads / Process Pool), თორემ 16-ბირთვიანი CPU-ს 15 ბირთვი უქმად იდგება!', 'Single-threaded loops use 1 of 16 cores (6%); parallelize heavy jobs across workers.'],
      ['SIMD ერთ ბრძანებაში ერთდროულად კრებს 4–16 რიცხვს (აუდიო, ფიზიკა, სურათების ფილტრი).', 'SIMD instructions process 4–16 numbers per clock cycle for media, crypto, and physics.'],
    ],
    [
      ['Branch Misprediction (~15 ციკლის ჯარიმა) არეულ, შემთხვევით დაუხარისხებელ პირობებზე.', 'Pipeline flushes (~15 lost cycles) on unpredictable random branches in tight loops.'],
      ['Spin-Wait (`while (!ready) {}`) წვავს 100% ბირთვს — ყოველთვის გამოიყენე Event / Promise / OS Wait.', 'Busy-waiting burns 100% CPU core power — yield via async events or OS condition variables.'],
    ],
    ['perf stat (IPC & Branch Misses)', 'Chrome CPU Flamechart'],
  ),
  'hardware:gpu': node(
    bi('GPU შედგება ათეულობით Streaming Multiprocessor-ისგან (ათასობით ALU). Vertex Shader ითვლის 3D კოორდინატებს, Rasterizer შლის სამკუთხედებს პიქსელებად, Fragment Shader კი ყველა პიქსელის ფერს პარალელურად ითვლის!', 'GPUs pack thousands of shader cores running Vertex transforms, hardware triangle rasterization, and parallel Fragment pixel shaders.'),
    ['1,000–16,000 ALU Cores', 'Vertex + Fragment Shaders', 'Instanced Draw Calls'],
    [
      ['Draw Call Batching / Instancing: 10,000 ნაწილაკი დახატე 1 Instanced გამოძახებით და არა 10,000 ცალკე Mesh-ით (ზუსტად ასე მუშაობს ეს 3D სცენა!).', 'GPU Instancing draws 20,000 particles in 1 draw call instead of 20,000 CPU-bound calls!'],
      ['WebGL / WebGPU და CSS `transform`/`opacity` მთლიანად GPU-ზე სრულდება CPU-ს დაუტვირთავად.', 'Shaders and composited CSS transforms run entirely on GPU silicon at 60–120fps.'],
      ['Tensor Cores აჩქარებს FP16/BF16/INT8 მატრიცების გამრავლებას AI მოდელებისთვის.', 'Dedicated Tensor Cores multiply FP16/INT8 matrices for neural networks at hundreds of TOPS.'],
    ],
    [
      ['Overdraw: ეკრანის ზომის ბევრი გამჭვირვალე ფენისა და მძიმე `backdrop-filter: blur()`-ის დადება ავსებს Fill-Rate-ს.', 'Heavy full-screen overdraw and stacked `backdrop-filter` blurs saturate mobile GPU fill-rate.'],
      ['Shader Branch Divergence: როცა მეზობელი პიქსელები სხვადასხვა მძიმე `if/else` ტოტში შედის.', 'Warp divergence inside GLSL shaders when neighboring pixels follow different heavy branches.'],
    ],
    ['Spector.js / RenderDoc', 'DevTools Layers & FPS Meter'],
  ),
  'hardware:bios': node(
    bi('თანამედროვე UEFI ცხოვრობს დედაპლატის SPI NOR Flash ჩიპში: ინიციალიზაციას უკეთებს DRAM კონტროლერს (Memory Training), ამოწმებს კრიპტოგრაფიულ ხელმოწერას (Secure Boot + TPM 2.0) და ტვირთავს OS Bootloader-ს EFI დანაყოფიდან.', 'UEFI firmware resides in SPI flash on the board, runs DRAM memory training, verifies Secure Boot cryptographic signatures with TPM 2.0, and launches the EFI OS loader.'),
    ['SPI Flash Firmware', 'POST + DRAM Training', 'UEFI Secure Boot + TPM'],
    [
      ['Secure Boot ამოწმებს OS ბირთვის ციფრულ ხელმოწერას, რათა Rootkit ვირუსი ჩართვამდე არ ჩაჯდეს.', 'Secure Boot cryptographically verifies the OS bootloader to block pre-OS rootkits.'],
      ['XMP / EXPO პროფილები და Memory Training განსაზღვრავს RAM-ის რეალურ სიხშირესა და სტაბილურობას.', 'DRAM training calibrates picosecond signal timings across motherboard memory traces.'],
      ['TPM 2.0 ჩიპი აპარატურულად ინახავს დისკის დაშიფვრის (BitLocker/FileVault) გასაღებებს.', 'Hardware TPM enclaves seal full-disk encryption keys against physical drive theft.'],
    ],
    [
      ['BIOS განახლების დროს კვების გათიშვა აზიანებს SPI ფლეშს (Dual-BIOS / Flashback აზღვევს).', 'Power loss mid-firmware flash bricks boards lacking Dual-BIOS / USB Flashback recovery.'],
      ['დამჯდარი CMOS CR2032 ელემენტი ანულებს საათს და იწვევს TLS სერტიფიკატების ვადის შეცდომებს ბრაუზერში!', 'A dead CMOS battery resets system year to 2000, causing HTTPS certificate failures everywhere!'],
    ],
    ['UEFI Setup & POST Codes', 'msinfo32 / tpm.msc'],
  ),
  'hardware:io': node(
    bi('USB-C / Thunderbolt აერთიანებს მონაცემებს (40 Gbps), DisplayPort ვიდეო-ნაკადსა და 100–240W Power Delivery-ს. შეყვანის მოწყობილობები აგზავნიან Hardware Interrupt-ებს 125–1000Hz სიხშირით.', 'USB4/Thunderbolt multiplexes 40Gbps PCIe data, DisplayPort scanout, and USB-PD power, while HID devices fire hardware interrupts at 125–1000Hz.'),
    ['HID Polling 125–1000Hz', 'USB-C / DisplayPort', 'Input-to-Photon Latency'],
    [
      ['კლიკიდან პიქსელის განათებამდე (Click-to-Photon) ჯაჭვი: USB/Touch Interrupt → OS → Browser Event → Render → VSync Scanout.', 'End-to-end input latency spans USB interrupt → OS queue → JS handler → GPU composite → panel scanout.'],
      ['Passive Event Listeners (`{ passive: true }` wheel/touch-ზე) ბრაუზერს აძლევს მყისიერი სქროლის უფლებას JS-ის ლოდინის გარეშე!', 'Passive touch/wheel listeners let the compositor scroll immediately without waiting on JS!'],
      ['აუდიო ბუფერი (WASAPI / CoreAudio) მუშაობს იზოლირებულ Real-Time პრიორიტეტულ ნაკადში ხმის წყვეტის თავიდან ასაცილებლად.', 'Real-time OS audio threads run elevated scheduling priority to prevent buffer underrun clicks.'],
    ],
    [
      ['Bluetooth A2DP vs Hands-Free პროფილი: მიკროფონის ჩართვისას Bluetooth ყურსასმენის ხმის ხარისხი ეცემა ორმხრივი არხის შეზღუდვის გამო.', 'Bluetooth headset audio drops to narrowband mono when an app activates the built-in microphone profile.'],
      ['უხარისხო USB-C კაბელი (მხოლოდ დამტენი ხაზებით) ვერ ატარებს მონაცემს ან გარე მონიტორის სიგნალს.', 'Charge-only USB-C cables omit high-speed differential pairs needed for DisplayPort or 10Gbps data.'],
    ],
    ['DevTools Performance Input Delay', 'USBView / Device Manager'],
  ),

  // ---- 2. MEMORY (5 nodes) ----
  'memory:cpu-cache': node(
    bi('L1 (32–64KB თითო ბირთვზე, ~1ns), L2 (512KB–2MB, ~4ns) და საერთო L3 ქეში (16–96MB, ~12ns) აგებულია 6-ტრანზისტორიან SRAM უჯრედებზე და ინარჩუნებს კოჰერენტულობას MESI პროტოკოლით ბირთვებს შორის.', 'Per-core L1/L2 and shared L3 caches use ultra-fast 6T SRAM cells synchronized across cores via hardware MESI cache-coherency protocols.'),
    ['L1 ~1ns / L2 ~4ns / L3 ~12ns', '64-Byte Cache Line', 'Hardware Prefetcher'],
    [
      ['მასივის თანმიმდევრული კითხვა (`for` უწყვეტ ბუფერზე) 1 Cache Line-ის მოტანით ეგრევე ახვედრებს მომდევნო 15 რიცხვს!', 'Sequential memory scans load 64 bytes at once, giving near-100% L1 cache hits via prefetching.'],
      ['ცხელი მონაცემები შეინახე კომპაქტურად — რაც უფრო ეტევა L2/L3 ქეშში, მით ნაკლებად იცდის CPU RAM-ზე.', 'Compact data representations keep hot working sets inside L2/L3 cache rather than stalling on DRAM.'],
      ['GPU-საც საკუთარი L1/L2 ტექსტურული ქეში აქვს სწრაფი შეიდერული წაკითხვისთვის.', 'GPUs similarly rely on spatial 2D texture caches for fast neighboring texel sampling.'],
    ],
    [
      ['Pointer Chasing (მიმოფანტული ობიექტები და Linked List) იწვევს მუდმივ Cache Miss-ს (~80ns ჯარიმა ყოველ ნაბიჯზე!).', 'Pointer-chasing scattered heap nodes triggers an 80ns DRAM stall on almost every hop.'],
      ['False Sharing: როცა ორი ბირთვი წერს ერთსა და იმავე 64-ბაიტიანი Cache Line-ის მეზობელ ცვლადებში.', 'False sharing invalidates cache lines back-and-forth when two threads mutate adjacent bytes.'],
    ],
    ['perf cache-misses', 'TypedArray Benchmarks'],
  ),
  'memory:ram-desk': node(
    bi('DRAM თითო ბიტს ინახავს მიკროსკოპულ კონდენსატორში (1T1C), რომელიც წამში ათობითჯერ საჭიროებს ელექტრულ განახლებას (Refresh) — ამიტომ დენის გათიშვისას მყისიერად იშლება. Dual-Channel DDR5/LPDDR5 აღწევს 50–200+ GB/s გამტარობას.', 'DRAM stores bits in tiny 1T1C capacitors requiring periodic millisecond charge refreshes — vanishing on power loss while delivering 50–200+ GB/s bandwidth.'),
    ['DDR5 / LPDDR5X', '~80ns Access Latency', '50–200+ GB/s Bandwidth'],
    [
      ['თითო გახსნილი ბრაუზერის ტაბი თავისი DOM-ით, V8 Heap-ითა და სურათების ტექსტურებით საშუალოდ 80–300MB RAM-ს იკავებს.', 'Each modern web tab consumes 80–300MB of RAM across DOM trees, V8 heap, and decoded image bitmaps.'],
      ['4000×3000 JPEG დისკზე 2MB-ია, მაგრამ გახსნისას RAM-ში იშლება `4000 × 3000 × 4 = 48 MB` დაუკუმშავ პიქსელებად!', 'A 2MB 12MP JPEG decompresses to 48MB of raw RGBA bitmap bytes in RAM/VRAM!'],
      ['Dual-Channel (2 იდენტური RAM მოდული) აორმაგებს მეხსიერების გამტარობას.', 'Dual-channel DIMM pairing doubles memory bus bandwidth for CPU and integrated graphics.'],
    ],
    [
      ['უზარმაზარი სურათების ორიგინალ ზომაში ჩატვირთვა ტელეფონის 4GB RAM-ს ავსებს (`srcset` ზოგავს 10-ჯერ!).', 'Serving full 4K images to mobile thumbnails blows out phone RAM budgets.'],
      ['In-Memory ქეში `maxSize` / LRU ლიმიტის გარეშე ნელ-ნელა ჭამს მთელ სერვერის მეხსიერებას.', 'Unbounded in-memory caches without LRU eviction inevitably crash long-running servers.'],
    ],
    ['Task Manager Memory Tab', 'Chrome Memory Allocation Timeline'],
  ),
  'memory:ssd-warehouse': node(
    bi('NVMe SSD პირდაპირ PCIe ხაზებზე ზის 64,000 პარალელური რიგის მხარდაჭერით. NAND Flash უჯრედები იკითხება გვერდებად (4–16KB), მაგრამ წაშლა ხდება მხოლოდ დიდ ბლოკებად (რამდენიმე MB) — ამას მართავს SSD-ს შიდა FTL პროცესორი და Wear Leveling.', 'NVMe drives sit directly on PCIe lanes; an internal Flash Translation Layer (FTL) CPU manages block erasures, TRIM, and wear leveling across NAND cells.'),
    ['NVMe PCIe 4.0 ~7,000 MB/s', '100,000× Faster Seek vs HDD', 'TRIM + Wear Leveling'],
    [
      ['პატარა ფაილების ათასობით შემთხვევითი კითხვა (IOPS) NVMe-ზე 500-ჯერ უფრო სწრაფია, ვიდრე ძველ მექანიკურ HDD-ზე.', 'Random 4K IOPS on NVMe (500k+ IOPS) outpace mechanical hard drives (~150 IOPS) by >3,000×.'],
      ['15% თავისუფალი ადგილი (Over-Provisioning) და TRIM ბრძანება უნარჩუნებს SSD-ს მაქსიმალურ სისწრაფეს წლობით.', 'Keeping 15% free space lets the SSD controller pre-erase blocks via TRIM without write stalls.'],
      ['SQLite და WAL ჟურნალირება იყენებს თანმიმდევრულ ჩაწერას SSD-ს რესურსისა და სისწრაფის მაქსიმიზაციისთვის.', 'Append-only WAL logs turn slow random disk mutations into blazing sequential writes.'],
    ],
    [
      ['დისკის 99%-ზე გავსება იწვევს OS-ის, ბრაუზერის ქეშისა და Swap-ის მოულოდნელ შეცდომებს.', ' hitting 0MB free disk breaks OS updates, swap files, and browser IndexedDB writes simultaneously.'],
      ['ნაგვის ყუთიდან წაშლილი ფაილის აღდგენა SSD-ზე TRIM-ის გაშვების შემდეგ შეუძლებელია — იქონიე Backup!', 'Once TRIM runs on an SSD, deleted blocks zero out permanently — data recovery requires backups!'],
    ],
    ['CrystalDiskInfo (SMART Health)', 'Resource Monitor Disk I/O'],
  ),
  'memory:files-tree': node(
    bi('ფაილური სისტემა (NTFS, APFS, ext4) ფაილის სახელს აბამს Inode / MFT მეტა-ჩანაწერთან (ზომა, უფლებები, ბლოკების მისამართები). ფაილის რეალურ ფორმატს განსაზღვრავს პირველი ბაიტები — Magic Bytes (მაგ. PNG იწყება `89 50 4E 47`-ით, PDF — `%PDF`-ით), და არა მხოლოდ სახელის დაბოლოება!', 'Filesystems map directory paths to Inode/MFT metadata pointers; file formats are truly identified by leading Magic Bytes (`89 50 4E 47` = PNG) rather than filename extensions alone!'),
    ['NTFS / APFS / ext4', 'Magic Bytes Header', 'Path & Permissions ACL'],
    [
      ['ფაილის ერთ საქაღალდედან მეორეში გადატანა იმავე დისკზე მყისიერია — იცვლება მხოლოდ მისამართი ხეში, გიგაბაიტები ადგილზე რჩება!', 'Moving a 20GB video within the same drive takes 1ms — only the directory pointer updates!'],
      ['სერვერზე ატვირთული ფაილი შეამოწმე Magic Bytes-ით და არა მხოლოდ `.jpg` გაფართოებით.', 'Validate user uploads by inspecting binary Magic Bytes, never trusting `.jpg` extensions blindly.'],
      ['Windows მალავს ცნობილ გაფართოებებს ნაგულისხმევად — ჩართე "File name extensions", რომ `invoice.pdf.exe` ეგრევე შეამჩნიო.', 'Enabling visible file extensions in Explorer exposes disguised `.pdf.exe` malware immediately.'],
    ],
    [
      ['Path Traversal (`../../etc/passwd`): სერვერზე მომხმარებლის გამოგზავნილი ფაილის სახელის პირდაპირ შეერთება გზასთან.', 'Path Traversal vulnerability when concatenating unsanitized user filenames on a server.'],
      ['Case-Sensitivity განსხვავება: Windows/macOS-ზე `Logo.png` და `logo.png` ერთია, Linux სერვერზე კი დეპლოისას 404-ს აგდებს!', 'Case mismatch (`Logo.png` vs `logo.png`) works locally on Windows/macOS then fails with 404 on Linux servers!'],
    ],
    ['file / Hex Viewer (Magic Bytes)', 'Explorer → Show File Extensions'],
  ),
  'memory:cloud-drive': node(
    bi('თანამედროვე Cloud Sync (Drive, iCloud, Dropbox) ფაილს ყოფს კრიპტოგრაფიულად ჰეშირებულ (SHA-256) 4MB ბლოკებად (Content-Addressable Chunks) — დიდი ფაილის შეცვლისას ქსელში იგზავნება მხოლოდ შეცვლილი პატარა ბლოკი (Delta Sync)!', 'Cloud storage splits files into SHA-256 content-addressed chunks, uploading only modified delta blocks and storing immutable version histories across data centers.'),
    ['Content-Addressed Chunks', 'Delta Sync + Versioning', '3-2-1 Backup Strategy'],
    [
      ['3-2-1 სტანდარტი: 3 ასლი, 2 სხვადასხვა მატარებელზე, 1 ფიზიკურად სხვა ლოკაციაზე/ღრუბელში.', '3-2-1 golden rule: 3 copies, 2 media types, 1 offsite/cloud with version history.'],
      ['`node_modules` და დიდი Build საქაღალდეები არასოდეს ჩადო Cloud Sync საქაღალდეში (ასობით ათასი წვრილი ფაილი ჭედავს სინქრონიზაციას; კოდისთვის არსებობს Git!).', 'Keep code repos with `node_modules` out of OneDrive/iCloud sync — use Git instead so 100k tiny files do not stall sync daemons!'],
      ['Version History საშუალებას გაძლევს დააბრუნო ფაილის 30 დღის წინანდელი მდგომარეობა დაზიანების შემთხვევაში.', 'Immutable 30-day version snapshots recover files even after accidental overwrites or ransomware.'],
    ],
    [
      ['Untested Backup: ბექაფი, რომლის აღდგენაც არასოდეს შეგიმოწმებია, სანდო ბექაფი არ არის.', 'An untested backup pipeline often discovers corrupted archives only during an emergency.'],
      ['საჯარო ბმულის (`Anyone with the link can edit`) დაუფიქრებლად გაზიარება პირად დოკუმენტზე.', 'Oversharing sensitive spreadsheets with "Anyone with the link" public permissions.'],
    ],
    ['Version History Restore Test', 'rclone / Cloud Audit Log'],
  ),

  // ---- 3. OPERATING SYSTEM (5 nodes) ----
  'os:kernel': node(
    bi('Kernel არის ერთადერთი პროგრამა, რომელიც სრულად მართავს CPU-ს, MMU-სა და Interrupt Descriptor Table-ს. აპლიკაციის ყოველი `read()`, `write()` ან `fetch()` საბოლოოდ გადადის Kernel-ის VFS ან TCP/IP სტეკში.', 'The Kernel owns hardware interrupts, virtual memory tables, the Virtual File System (VFS), and the network TCP/IP stack.'),
    ['Syscall Boundary', 'Interrupts & Timers', 'Kernel TCP/IP + VFS'],
    [
      ['Context Switch (ერთი პროცესიდან მეორეზე გადართვა) ჯდება სულ რამდენიმე მიკროწამი რეგისტრების შენახვა-აღდგენით.', 'Hardware context switches save/restore CPU registers in microseconds across thousands of threads.'],
      ['Zero-Copy (`sendfile` / DMA) პირდაპირ აგზავნის ფაილს დისკის ქეშიდან ქსელის ბარათში User-space კოპირების გარეშე.', 'Kernel zero-copy paths stream files from disk cache straight to NIC buffers without user-space copies.'],
      ['უსაფრთხოების განახლებები პირველ რიგში სწორედ Kernel-ის იზოლაციის ხვრელებს კეტავს.', 'OS security patches harden kernel syscall validation against sandbox-escape exploits.'],
    ],
    [
      ['Syscall Storm: მილიონი 1-ბაიტიანი ჩაწერა ბუფერიზაციის გარეშე 100-ჯერ ნელია, ვიდრე ერთი 1MB ჩაწერა.', 'Issuing millions of unbuffered 1-byte syscalls wastes CPU on Ring 3 ↔ Ring 0 transitions.'],
      ['Deadlock: ორი ნაკადი ერთმანეთის დაკავებულ რესურსს უსასრულოდ ელოდება.', 'Deadlocks occur when two threads hold locks in opposite order and wait forever.'],
    ],
    ['ProcMon / strace / dtrace', 'perf top'],
  ),
  'os:processes': node(
    bi('ყოველ პროცესს აქვს საკუთარი PID, ვირტუალური მისამართთა სივრცე, Environment ცვლადები, გახსნილი ფაილების ცხრილი და 1 ან მეტი Thread. პროცესებს შორის კომუნიკაცია ხდება IPC არხებით (Pipes, Sockets, Shared Memory).', 'Each process holds an isolated virtual address space, PID, file descriptor table, and threads, communicating across boundaries strictly via IPC.'),
    ['PID & Virtual Memory', 'IPC Pipes / Sockets', 'Crash Containment'],
    [
      ['Electron და Chrome იყენებს იზოლირებულ Main, Renderer და Utility პროცესებს — ზუსტად ამიტომ ერთი ტაბის კრაში ბრაუზერს არ ხურავს!', 'Chromium & Electron isolate UI renderers from privileged main processes via typed IPC channels!'],
      ['Graceful Shutdown (`SIGTERM` → კავშირების დასრულება → გასვლა) იცავს მონაცემებს იძულებითი გათიშვისგან (`SIGKILL`).', 'Handling `SIGTERM` cleanly flushes open writes before process termination.'],
      ['ფონური Autostart პროგრამების გათიშვა ათავისუფლებს გიგაბაიტობით RAM-სა და CPU ციკლებს.', 'Pruning unnecessary startup daemons reclaims gigabytes of baseline RAM.'],
    ],
    [
      ['Zombie / Orphan Process: მშობელმა პროგრამამ გაუშვა დამხმარე პროცესი და დახურვისას უკან დარჩა ფონურად.', 'Orphaned child processes keep ports (`EADDRINUSE` on `:3000`) locked after crashes.'],
      ['Priority Inversion: მაღალი პრიორიტეტის UI ნაკადი ელოდება დაბალი პრიორიტეტის ფონურ ნაკადს.', 'UI thread stalls waiting on a lock held by a throttled background thread.'],
    ],
    ['Task Manager / Process Explorer', 'netstat -ano / lsof -i'],
  ),
  'os:drivers': node(
    bi('დრაივერი თარგმნის OS-ის სტანდარტულ API-ს (DirectX/Vulkan/WebGPU, CoreAudio, NDIS) კონკრეტული ჩიპის PCIe MMIO რეგისტრებსა და DMA Ring Buffer-ებზე. თანამედროვე OS-ები დრაივერების ნაწილს User-Mode-ში გადააქვს სტაბილურობისთვის.', 'Drivers map abstract OS graphics/audio/network APIs onto device-specific PCIe memory-mapped registers and DMA ring buffers.'),
    ['WHQL / Signed Drivers', 'Vulkan / DX12 / Metal', 'User-Mode Driver Isolation'],
    [
      ['მხოლოდ ციფრულად ხელმოწერილი (Signed) ოფიციალური დრაივერები იტვირთება თანამედროვე 64-ბიტიან Kernel-ში.', '64-bit OS kernels enforce cryptographic driver signatures to block malicious kernel modules.'],
      ['WebGL / WebGPU შეიდერებს სწორედ ვიდეობარათის დრაივერი კომპილირებს კონკრეტული GPU-ს მანქანურ კოდში!', 'Your GPU driver compiles GLSL/WGSL shaders on the fly into hardware-specific GPU instructions!'],
      ['სტანდარტული USB კლასის დრაივერები (HID, UVC კამერა, UAC აუდიო) მუშაობს ყოველგვარი ინსტალაციის გარეშე.', 'USB class-compliant mics, cameras, and keyboards work universally via built-in OS drivers.'],
    ],
    [
      ['GPU Driver Reset (TDR): თუ შეიდერი 2 წამზე მეტხანს გაიჭედა, OS გადატვირთავს ვიდეოდრაივერს (`webglcontextlost`).', 'Long-running GPU shaders (>2s) trigger OS Timeout Detection & Recovery (`webglcontextlost`).'],
      ['ყალბი „Driver Updater“ პროგრამები აყენებს არათავსებად ვერსიებს ან Adware-ს.', 'Third-party "driver cleaner/booster" apps bundle adware and mismatched binaries.'],
    ],
    ['Windows Update / Vendor GPU Tools', 'chrome://gpu Diagnostics'],
  ),
  'os:gui-cli': node(
    bi('GUI ფანჯრების მენეჯერი (DWM / Quartz / Wayland) და CLI Shell (PowerShell, Bash, Zsh) ორივე ერთსა და იმავე OS API-ს იძახებს. CLI-ს ძალაა Composable Pipes (`stdout | stdin`), Exit კოდები (`0` = წარმატება) და სკრიპტინგი.', 'Window compositors (GUI) and shells (PowerShell/Bash/Zsh) invoke the exact same OS syscalls; CLI shines via composable streams, exit codes, and automation.'),
    ['stdin / stdout / stderr', 'Exit Code 0 vs !=0', 'PowerShell / Bash / Zsh'],
    [
      ['ნებისმიერი Build, ტესტი და Deploy სერვერზე სრულდება CLI ბრძანებებით (`npm test`, `git status`), რადგან სერვერებს ეკრანი საერთოდ არ აქვს.', 'Cloud CI/CD and servers run headless — mastering basic CLI commands unlocks full automation.'],
      ['კლავიშზე `Tab` დაჭერა ტერმინალში თვითონ ასრულებს ფაილის სახელს და გიცავს ორთოგრაფიული შეცდომისგან.', 'Tab-completion and command history (`↑` / `Ctrl+R`) prevent typos and speed up terminal work.'],
      ['`--dry-run` ფლაგი ბევრ ბრძანებაში გაჩვენებს რა შეიცვლება რეალური წაშლის/შესრულების გარეშე.', '`--dry-run` previews destructive batch operations safely before touching real files.'],
    ],
    [
      ['`rm -rf` / `Remove-Item -Recurse` არასწორ საქაღალდეში — ნაგვის ყუთს გვერდს უვლის!', 'Recursive CLI deletes bypass the Recycle Bin — verify `pwd` before running!'],
      ['ტერმინალში საიდუმლო პაროლის/ტოკენის პირდაპირ ბრძანებაში ჩაწერა რჩება Shell History ფაილში!', 'Passing raw secrets on command lines persists them in plaintext shell history files.'],
    ],
    ['Windows Terminal / Zsh', 'Ctrl+R History Search'],
  ),
  'os:os-family': node(
    bi('UNIX/POSIX შტო (Linux, macOS, iOS, Android — Linux Kernel-ზე) და Windows NT შტო განსხვავდება ფაილის გზებით (`/` vs `\\`), უფლებების მოდელითა და ბინარული ფორმატით (`ELF` / `Mach-O` vs `PE .exe`), მაგრამ ვებ-სტანდარტები ყველა მათგანს ერთ პლატფორმად კრავს.', 'POSIX systems (Linux, macOS, iOS, Android) and Windows NT differ in executable formats (ELF/Mach-O/PE) and paths (`/` vs `\\`), unified globally by open Web standards.'),
    ['Windows NT · Darwin · Linux', 'ELF / Mach-O / PE', 'Web Universal Runtime'],
    [
      ['Node.js-სა და Python-ში გზების ასაწყობად გამოიყენე `path.join()` და არა ხელით ჩაწერილი `"\\"` — კოდი იმუშავებს Windows-ზეც და Linux-ზეც!', 'Always use `path.join()` rather than hardcoded `\\` so scripts run on both Windows dev laptops and Linux servers!'],
      ['WSL2 (Windows Subsystem for Linux) Windows-შივე უშვებს ნამდვილ Linux Kernel-ს დეველოპერებისთვის.', 'WSL2 runs a real Linux kernel right inside Windows for seamless server parity.'],
      ['iOS და Android ყველა აპს მკაცრ იზოლირებულ Sandbox-ში უშვებს ნაგულისხმევად.', 'Mobile OSes pioneered strict per-app sandboxing and revocable runtime permissions.'],
    ],
    [
      ['Line Endings (`CRLF \\r\\n` Windows-ზე vs `LF \\n` Linux-ზე) აფუჭებს Shell სკრიპტებს `.gitattributes`-ის გარეშე.', '`CRLF` vs `LF` line-ending mismatches break Linux container startup scripts without `.gitattributes`.'],
      ['მხოლოდ ერთ OS-ზე დატესტილი შრიფტი ან სქროლბარი სხვა სისტემაზე განსხვავებულად ჩანს.', 'Assuming macOS overlay scrollbars causes unexpected layout shifts on Windows visible scrollbars.'],
    ],
    ['WSL2 / Docker Desktop', 'path.posix / .gitattributes'],
  ),

  // ---- 4. INTERNET (5 nodes) ----
  'internet:wifi-cable': node(
    bi('Wi-Fi იყენებს საერთო რადიოსპექტრს (Half-Duplex CSMA/CA — მოწყობილობები რიგ-რიგობით საუბრობენ და ამოწმებენ შეჯახებას), ხოლო Gigabit Ethernet იყენებს 4 დაგრეხილ სპილენძის წყვილს (Full-Duplex — გაგზავნა და მიღება ერთდროულად ნულოვანი კოლიზიით).', 'Wi-Fi shares half-duplex airwaves via CSMA/CA collision avoidance, whereas twisted-pair Ethernet runs full-duplex point-to-point with near-zero jitter.'),
    ['Wi-Fi 6/6E Half-Duplex', 'Ethernet Full-Duplex', 'RSSI -50dBm Good / -80dBm Bad'],
    [
      ['რადიოსიგნალის ძალა ეცემა მანძილის კვადრატით + რკინაბეტონის კედელი აკლებს ~10–15 dB-ს (ენერგიის 90%-ს!).', 'Reinforced concrete walls attenuate 5GHz Wi-Fi by 10–15 dB (~90% signal energy loss).'],
      ['ლაივ სტრიმინგის, ლექციისა და სერვერისთვის კაბელი აქრობს Jitter-ს (პინგის ხტუნაობას).', 'Wired Ethernet eliminates latency spikes during live lectures, gaming, and video calls.'],
      ['WPA3 დაშიფვრა იცავს სახლის Wi-Fi ტალღებს ჰაერში მოსმენისგან.', 'WPA3 personal encryption protects local radio frames even before HTTPS.'],
    ],
    [
      ['Hidden Packet Loss (2–5%): სისწრაფის ტესტი ნორმალურია, მაგრამ Zoom/Meet ხმა წყდება პაკეტების ხელახალი გაგზავნის გამო.', '3% Wi-Fi packet loss looks fine on download speedtests yet ruins real-time voice calls.'],
      ['დაზიანებული Ethernet კაბელი გადადის 1000 Mbps-დან 100 Mbps ან 10 Mbps რეჟიმზე.', 'A kinked Cat5e cable silently renegotiates link speed down from 1Gbps to 100Mbps.'],
    ],
    ['netsh wlan show interfaces', 'iperf3 / Ping Jitter Test'],
  ),
  'internet:home-router': node(
    bi('როუტერი ინახავს NAT Conntrack ცხრილს: როცა შენი ლეპტოპი (`192.168.1.15:54321`) უკავშირდება სერვერს, როუტერი ცვლის გამგზავნს შენი სახლის საჯარო IP-ით, ხოლო დაბრუნებულ პასუხს პორტის მიხედვით ზუსტად შენს ლეპტოპს უბრუნებს.', 'Home routers maintain a NAT connection-tracking table mapping private LAN IP:port pairs (`192.168.x.x`) onto your single public ISP IPv4 address (or native IPv6).'),
    ['DHCP + Private 192.168.x.x', 'NAT Connection Table', 'IPv4 vs 128-bit IPv6'],
    [
      ['`192.168.x.x` და `10.x.x.x` არის შიდა (Private) მისამართები — მსოფლიოში მილიონობით ბინას იგივე შიდა IP აქვს!', '`192.168.x.x` is a private LAN address reused inside millions of homes behind NAT.'],
      ['`localhost` (`127.0.0.1`) საერთოდ არ გადის როუტერში — პირდაპირ შენსავე კომპიუტერის შიგნით ბრუნდება!', '`localhost` (`127.0.0.1`) loops back inside your OS kernel without ever touching the router!'],
      ['UPnP-ის გამორთვა და როუტერის firmware განახლება იცავს საოჯახო IoT მოწყობილობებს.', 'Disabling UPnP prevents compromised smart-home gadgets from opening public firewall ports.'],
    ],
    [
      ['IP Conflict / DHCP Exhaustion არასწორად დაყენებული სტატიკური IP-ის გამო.', 'Manual static IP collisions kick devices intermittently off the LAN.'],
      ['CGNAT (როცა პროვაიდერი ერთ საჯარო IP-ს რამდენიმე ბინაზე აზიარებს) ბლოკავს სახლიდან სერვერის გარე გახსნას Tunnel-ის გარეშე.', 'ISP Carrier-Grade NAT prevents hosting inbound ports without Cloudflare Tunnel / Tailscale.'],
    ],
    ['ipconfig /all', 'Router Gateway Diagnostics'],
  ),
  'internet:packets': node(
    bi('Ethernet-ის სტანდარტული ფრეიმი იტევს 1,500 ბაიტს (MTU). TCP ყოფს ნაკადს სეგმენტებად, ნომრავს თითოეულს (`Sequence Number`), ითხოვს მიღების დასტურს (`ACK`) და არეგულირებს სიჩქარეს (`Congestion Control: Cubic / BBR`) ხაზის გამტარობის მიხედვით.', 'Standard 1500-byte MTU packets carry IP headers and TCP sequence numbers, ACK receipts, and BBR/Cubic congestion windows.'),
    ['1500-Byte MTU', 'TCP Seq/ACK Reliability', 'BBR Congestion Control'],
    [
      ['TCP გარანტიას იძლევა, რომ არც ერთი ბაიტი არ დაიკარგება და არ აირევა რიგითობა — იდეალურია ვებ-გვერდებისა და ფაილებისთვის.', 'TCP guarantees ordered, lossless byte delivery even when packets travel different physical paths.'],
      ['TCP Slow Start იწყებს მცირე პაკეტებით და ყოველ RTT-ზე აორმაგებს სიჩქარეს — ამიტომ მაღალი Ping ანელებს პატარა ფაილების ჩატვირთვას!', 'TCP Slow Start ramps window size per RTT — making high latency expensive even on gigabit fiber!'],
      ['UDP არ ელოდება დაკარგული პაკეტის ხელახლა მოსვლას — გამოიყენება ლაივ ვიდეოზარებსა და QUIC-ში.', 'UDP skips head-of-line retransmission stalls, powering live WebRTC video and QUIC.'],
    ],
    [
      ['MTU Blackhole (VPN-ზე 1500-ბაიტიანი პაკეტი არ ეტევა ტუნელში და დიდი საიტები ეკიდება, პინგი კი მუშაობს!).', 'MTU fragmentation blackholes over VPNs allow small pings while hanging large TLS/HTTP payloads.'],
      ['TCP Head-of-Line Blocking: ერთი დაკარგული პაკეტი აყოვნებს მის უკან მომავალ უკვე მოსულ პაკეტებსაც.', 'A single dropped TCP packet stalls delivery of subsequent buffered packets until retransmitted.'],
    ],
    ['Wireshark Packet Capture', 'ping -f -l 1472 (MTU Check)'],
  ),
  'internet:dns-book': node(
    bi('იერარქიული განაწილებული რეესტრი: Browser Cache → OS Resolver → Recursive Resolver (`1.1.1.1` / `8.8.8.8`) → Root (`.`) → TLD (`.ge` / `.com`) → Authoritative Nameserver (`A` IPv4, `AAAA` IPv6, `CNAME`, `TXT`). DoH/DoT შიფრავს თვითონ DNS კითხვასაც.', 'Hierarchical resolution walks Root (`.`), TLD (`.ge`/`.com`), and Authoritative servers for A/AAAA/CNAME records, encrypted via DNS-over-HTTPS (DoH).'),
    ['Root → TLD → Authoritative', 'A / AAAA / CNAME / TXT', 'DoH Encrypted DNS'],
    [
      ['`<link rel="preconnect" href="https://api.example.com">` წინასწარ ასრულებს DNS + TCP + TLS ხელის ჩამორთმევას!', '`<link rel="preconnect">` completes DNS, TCP, and TLS handshakes ahead of first API use!'],
      ['`1.1.1.1` (Cloudflare) ან `8.8.8.8` (Google) ხშირად უფრო სწრაფი და სტაბილურია, ვიდრე ნაგულისხმევი პროვაიდერის DNS.', 'Fast anycast resolvers (`1.1.1.1` / `8.8.8.8`) often beat sluggish default ISP DNS servers.'],
      ['`TXT` ჩანაწერები გამოიყენება დომენის ფლობის დასადასტურებლად და იმეილის გაყალბებისგან დასაცავად (SPF/DKIM/DMARC).', 'DNS `TXT` records verify domain ownership and prevent spoofed phishing emails via SPF/DMARC.'],
    ],
    [
      ['DNS Propagation Delay: ძველი მაღალი TTL-ის (`86400s`) გამო მომხმარებლების ნაწილი 24 საათი ისევ ძველ IP-ზე მიდის.', '24-hour DNS TTLs keep routing cached users to decommissioned IPs after server migrations.'],
      ['CNAME at Root Apex შეცდომა დომენის კონფიგურაციისას აზიანებს ელფოსტის `MX` ჩანაწერებს.', 'Misplacing CNAME records at the root zone apex breaks MX email delivery records.'],
    ],
    ['nslookup / dig +trace', 'chrome://net-internals/#dns'],
  ),
  'internet:isp-sea': node(
    bi('ინტერნეტი არის ~80,000 დამოუკიდებელი ქსელის (Autonomous Systems — AS) ერთობა, რომლებიც IXP გაცვლის წერტილებში (მაგ. ფრანკფურტის DE-CIX) უერთდებიან ერთმანეთს BGP პროტოკოლით. ოკეანის კაბელებში WDM ლაზერები ერთ მინის ძაფში ათობით სხვადასხვა ფერის ტალღას ატარებს (Terabits/sec)!', 'The global internet interconnects ~80,000 Autonomous Systems via BGP at major IXPs (like Frankfurt DE-CIX) over DWDM submarine fibers carrying multi-terabit laser wavelengths.'),
    ['DWDM Multi-Color Lasers', 'BGP Autonomous Systems', 'Tbilisi→Frankfurt ~45–55ms'],
    [
      ['ფიზიკის ზღვარი: თბილისი → ვირჯინია (~9,500 კმ კაბელით) მხოლოდ სინათლის გზას წინ და უკან ~95 მწმ-ს ანდომებს + როუტერები = ~145 მწმ.', 'Speed of light in fiber sets an unbreakable ~145ms RTT floor between Tbilisi and US-East Virginia!'],
      ['სწორედ ამ ფიზიკური კანონის გამო ინახავენ სერვერებსა და CDN კვანძებს მომხმარებელთან ახლოს (მაგ. ფრანკფურტში ან თბილისში).', 'Because software cannot beat the speed of light, Edge CDNs move data physically closer to users.'],
      ['ოპტიკურ კაბელში ყოველ 60–80 კმ-ში დგას ოპტიკური გამაძლიერებელი (EDFA), რომელსაც კაბელის სპილენძის გარსში გაშვებული დენი კვებავს ზღვის ფსკერზე.', 'Submarine repeaters amplify laser light every ~70km directly on the ocean floor without electronics conversion.'],
    ],
    [
      ['Suboptimal ISP Peering: ორ მეზობელ ქვეყანას შორის პაკეტი შეიძლება ფრანკფურტის გავლით წავიდეს პირდაპირი Peering-ის არარსებობისას.', 'Poor ISP peering can trombone regional traffic thousands of kilometers through Frankfurt and back.'],
      ['ღუზით ან მეწყერით კაბელის გაწყვეტა ზრდის დატვირთვასა და პინგს მეზობელ სარეზერვო მაგისტრალებზე.', 'Submarine cable cuts shift terabits onto backup routes, temporarily elevating regional RTT.'],
    ],
    ['submarinecablemap.com', 'traceroute / bgp.he.net'],
  ),

  // ---- 5. CLOUD (5 nodes) ----
  'cloud:cdn-edge': node(
    bi('Anycast IP მისამართით მომხმარებელი ავტომატურად ხვდება გეოგრაფიულად უახლოეს Edge PoP-ზე. ჰეშირებული ფაილები (`app.8f3a.js`) ინახება `Cache-Control: public, max-age=31536000, immutable` ჰედერით, დინამიკური კი `s-maxage` + `stale-while-revalidate`-ით.', 'Anycast routing steers users to the nearest regional Edge PoP, serving content-hashed assets immutably and dynamic HTML via `stale-while-revalidate`.'),
    ['Anycast Nearest PoP', 'Cache-Control + ETag', 'Brotli / Zstd Compression'],
    [
      ['Brotli (`br`) შეკუმშვა Edge-ზე 20–25%-ით ამცირებს HTML/CSS/JS ზომას ძველ Gzip-თან შედარებით.', 'Edge Brotli compression shrinks text bundles 20–25% further than legacy Gzip.'],
      ['ჰეშირებული ფაილის სახელები (`main.a91c.js`) იძლევა 1-წლიანი უსაფრთხო ქეშირების საშუალებას მყისიერი განახლებით ახალ დეპლოიზე.', 'Content-hashed filenames allow 1-year immutable caching with zero stale-asset risk on deploy.'],
      ['Edge Workers ამოწმებს JWT-ს, Geo-ლოკაციასა და A/B ტესტებს პირდაპირ უახლოეს ქალაქში 2 მწმ-ში.', 'Lightweight Edge Functions run auth redirects and geo-routing within ~2ms of the user.'],
    ],
    [
      ['Accidental Private Caching: პერსონალური API პასუხის `Cache-Control: public`-ით დაქეშვა სხვა მომხმარებელს აჩვენებს სხვის პროფილს!', 'Caching authenticated responses publicly leaks one user’s private data to the next visitor!'],
      ['Cache Busting Query (`?t=random`): ყოველ ჯერზე აუქმებს CDN ქეშს და ტვირთავს მთავარ სერვერს.', 'Random query strings defeat CDN caching and hammer origin servers directly.'],
    ],
    ['curl -I (cf-cache-status: HIT)', 'WebPageTest Edge TTFB'],
  ),
  'cloud:balancer': node(
    bi('L4/L7 Reverse Proxy (Envoy, Nginx, Cloudflare, ALB) წყვეტს TLS კავშირს, ამოწმებს Health Check-ებს (`/healthz`), ზღუდავს ბოტებს (Rate Limiting / WAF) და ანაწილებს მოთხოვნებს Least-Requests ან Round-Robin ალგორითმით ჯანსაღ სერვერებზე.', 'L7 Load Balancers terminate TLS, run `/healthz` probes, enforce WAF rate limits, and route requests via least-outstanding-requests algorithms.'),
    ['L4 TCP / L7 HTTP Proxy', 'Active Health Checks', 'WAF + Rate Limiting'],
    [
      ['Rolling / Blue-Green Deploy: გამანაწილებელი ნელ-ნელა გადართავს ტრაფიკს ახალ ვერსიაზე ისე, რომ საიტი 1 წამითაც არ ითიშება.', 'Blue-Green & Rolling deploys shift traffic seamlessly with zero user-facing downtime.'],
      ['Rate Limiting (`429 Too Many Requests`) იცავს API-ს პაროლის გამოცნობის ბოტებისა და DDoS-ისგან.', 'Token-bucket rate limiting (`HTTP 429`) shields login and expensive AI endpoints from abuse.'],
      ['Connection Pooling ამცირებს სერვერსა და ბაზას შორის ახალი კავშირების გახსნის ხარჯს.', 'Keep-alive upstream pools eliminate repetitive TCP handshakes inside the data center.'],
    ],
    [
      ['Shallow Health Check: `/healthz` აბრუნებს `200 OK`-ს მაშინაც, როცა სერვერმა ბაზასთან კავშირი დაკარგა.', 'Superficial `/healthz` endpoints report healthy while downstream DB connections are dead.'],
      ['Missing `X-Forwarded-For` კონფიგურაცია: ყველა მომხმარებლის IP ჩანს როგორც Load Balancer-ის შიდა IP.', 'Misconfigured proxy headers make every visitor appear under one internal balancer IP, breaking rate limits.'],
    ],
    ['Envoy / Nginx Access Logs', 'k6 / Artillery Load Testing'],
  ),
  'cloud:web-server': node(
    bi('Stateless API სერვისი (Node/Go/Rust/.NET): იღებს HTTP მოთხოვნას, ამოწმებს სქემას (Zod/OpenAPI), ადასტურებს Auth ტოკენსა და უფლებებს, ასრულებს ბიზნეს-ტრანზაქციას და აბრუნებს სტანდარტულ HTTP სტატუსსა და JSON/SSE პასუხს.', 'Stateless API workers validate input schemas, enforce authorization invariants, coordinate DB transactions, and emit structured JSON/SSE responses.'),
    ['200/201 · 400/401/403/404 · 429/500', 'Stateless Containers', 'Idempotent Mutations'],
    [
      ['Stateless ოქროს წესი: სერვერის ლოკალურ RAM-ში არ შეინახო სესია — მაშინ ნებისმიერ 100 სერვერს შეუძლია უპასუხოს მომდევნო კლიკს!', 'Keeping API workers stateless lets any container instance serve any user request interchangeably.'],
      ['HTTP სტატუსების სიზუსტე: `400` არასწორი ველი, `401` შეუსვლელი, `403` უფლების გარეშე, `404` არ არსებობს, `429` ლიმიტი, `500` სერვერის ბაგი.', 'Semantic HTTP codes (`400/401/403/404/429/500`) let frontend retry logic behave intelligently.'],
      ['Cursor Pagination (`?after=id&limit=25`) ბევრად სწრაფი და ზუსტია დიდ სიებზე, ვიდრე `OFFSET 50000`.', 'Keyset cursor pagination stays O(1) at page 10,000 where SQL `OFFSET` slows to a crawl.'],
    ],
    [
      [' returning `200 OK` with `{ error: "failed" }`: ატყუებს მონიტორინგსაც და ფრონტენდის ქეშსაც!', 'Returning HTTP `200 OK` for errors breaks CDN caching, observability alerts, and client query retries!'],
      ['Missing Timeout გარე სერვისის გამოძახებისას — ერთი გაჭედილი პარტნიორი API ავსებს შენი სერვერის ყველა ნაკადს.', 'Calling external APIs without strict timeouts lets one slow vendor stall your entire worker pool.'],
    ],
    ['OpenAPI / Postman / Bruno', 'Structured JSON Logs + TraceID'],
  ),
  'cloud:database': node(
    bi('რელაციური ძრავა (PostgreSQL): იცავს ACID გარანტიებს (Atomicity, Consistency, Isolation, Durability) Write-Ahead Log (WAL)-ითა და MVCC კონკურენტულობით (კითხვა არ ბლოკავს ჩაწერას!). B-Tree და GIN ინდექსები ძებნას აქცევს $O(\\log n)$-ად.', 'PostgreSQL enforces ACID transactions via Write-Ahead Logging (WAL) and MVCC snapshot isolation while B-Tree/GIN indexes accelerate lookups to O(log n).'),
    ['ACID + MVCC Snapshots', 'B-Tree Index O(log n)', 'Row-Level Security (RLS)'],
    [
      ['ტრანზაქცია (`BEGIN ... COMMIT`): თანხის გადარიცხვის ორივე ნაბიჯი ან ერთად სრულდება, ან შეცდომისას სრულად უქმდება (`ROLLBACK`).', 'Atomic transactions guarantee multi-step transfers either commit completely or roll back cleanly.'],
      ['ინდექსის გარეშე `WHERE email = ...` ამოწმებს მილიონივე სტრიქონს (Seq Scan); B-Tree ინდექსით — სულ ~20 შედარებას!', 'A B-Tree index finds 1 email among 10,000,000 rows in ~23 comparisons instead of scanning gigabytes!'],
      ['Supabase / PostgreSQL RLS წესებს ამოწმებს პირდაპირ ბაზის ბირთვში თითოეულ სტრიქონზე.', 'Postgres Row-Level Security enforces per-user ownership directly inside the database engine.'],
    ],
    [
      ['Connection Exhaustion: Serverless ფუნქციებიდან ასობით პირდაპირი DB კავშირის გახსნა Pooler-ის (PgBouncer) გარეშე.', 'Serverless bursts exhausting Postgres `max_connections` without a connection pooler (PgBouncer/Supavisor).'],
      ['`DELETE FROM users` ან `UPDATE` `WHERE` პირობის გარეშე Production ბაზაზე!', 'Running manual `UPDATE`/`DELETE` statements without a transaction or `WHERE` clause!'],
    ],
    ['EXPLAIN (ANALYZE, BUFFERS)', 'pg_stat_statements'],
  ),
  'cloud:datacenter': node(
    bi('ფიზიკური Cloud ინფრასტრუქტურა: 42U სერვერული კარადები, Top-of-Rack 100GbE ოპტიკური სვიჩები, Hot/Cold Aisle თხევადი და ჰაერის გაგრილება (PUE ~1.12), UPS ბატარეების დარბაზი და დიზელ-გენერატორები უწყვეტი კვებისთვის.', 'Physical cloud facilities house 42U server racks, 100/400GbE Clos spine-leaf fabrics, liquid/aisle cooling (PUE ~1.12), UPS battery banks, and N+1 diesel generators.'),
    ['Tier IV Redundancy', '100/400GbE Spine-Leaf', 'PUE ~1.12 Efficiency'],
    [
      ['სერვერებს არ აქვს არც მონიტორი და არც კლავიატურა — ათასობით მანქანას ავტომატური ორკესტრატორი (Kubernetes) მართავს.', 'Data center blades run headless; Kubernetes schedules containers across thousands of machines automatically.'],
      ['East-West ტრაფიკი (სერვერი ↔ ბაზა ერთ შენობაში) მოძრაობს <0.5 მილიწამში 100GbE ოპტიკით.', 'Intra-datacenter server-to-DB hops take <0.5ms over 100GbE fiber — keep chatty DB loops inside the same region!'],
      ['ფიზიკური უსაფრთხოება მოიცავს ბიომეტრიასა და დაზიანებული დისკების ფიზიკურ დაქუცმაცებას (Shredding).', 'Decommissioned cloud drives undergo cryptographic wipe and physical industrial shredding.'],
    ],
    [
      ['Cross-Region Chatty Architecture: API ფრანკფურტშია, ბაზა კი ვირჯინიაში — ყოველი SQL მოთხოვნა +130ms-ს კარგავს!', 'Placing your API server in Europe and your Database in the US adds +130ms to every single SQL query!'],
      ['Zone Failure: ერთ კარადაში ან ერთ კვების ხაზზე დამოკიდებულება სარეზერვო ზონის გარეშე.', 'Deploying primary and replica DBs inside the exact same availability zone.'],
    ],
    ['Cloud Region Ping Matrix', 'Kubernetes / Container Metrics'],
  ),

  // ---- 6. BROWSER (6 nodes) ----
  'browser:url-http': node(
    bi('URL სტრუქტურა (`scheme://host:port/path?query#hash`) განსაზღვრავს Origin-ს (`scheme + host + port` — ბრაუზერის უსაფრთხოების მთავარ საზღვარს!). `#hash` რჩება მხოლოდ კლიენტზე, ხოლო HTTP მოთხოვნა აგზავნის Method-ს (`GET/POST`), Headers-სა და Body სტრიმს.', 'A URL defines the security Origin (`scheme + host + port`), server path/query, and client-only `#hash`, driving HTTP methods, headers, and streaming bodies.'),
    ['Origin = Scheme+Host+Port', 'GET Idempotent / POST Mutate', 'CORS & Security Headers'],
    [
      ['`GET` მოთხოვნა არასოდეს უნდა ცვლიდეს ან შლიდეს მონაცემს — ბრაუზერმა ან პრეფეტჩერმა შეიძლება ბმული წინასწარ ჩამოტვირთოს!', '`GET` requests must stay side-effect free because browsers and link previews prefetch URLs!'],
      ['URL არის საუკეთესო State მენეჯერი: ძებნა, ფილტრი და გვერდი URL-ში ნიშნავს, რომ ბმულის გაზიარება და `Back` ღილაკი უშეცდომოდ მუშაობს.', 'Storing filters and active tabs in URL query params gives free bookmarking, sharing, and Back-button support.'],
      ['CORS (`Access-Control-Allow-Origin`) იცავს მომხმარებელს, რომ უცხო საიტმა მისი სესიით სხვა დომენის API არ წაიკითხოს.', 'Same-Origin Policy + CORS stop malicious tabs from reading private cross-origin API responses.'],
    ],
    [
      ['პაროლის ან საიდუმლო ტოკენის URL Query-ში ჩაწერა (`?token=secret`) — ხვდება ბრაუზერის ისტორიაში, სერვერის ლოგებსა და Referer ჰედერში!', 'Putting tokens or PII in URL query strings leaks them into browser history, server logs, and Referer headers!'],
      ['Mixed Content: `https://` გვერდიდან `http://` სკრიპტის ან სურათის გამოძახებას ბრაუზერი დაბლოკავს.', 'Browsers block insecure `http://` subresources loaded inside `https://` pages (Mixed Content).'],
    ],
    ['F12 → Network Tab (Headers/Timing)', 'URL & URLSearchParams API'],
  ),
  'browser:html-node': node(
    bi('HTML სტრიმი პირდაპირ გარდაიქმნება C++-ში აგებულ DOM ობიექტების ხედ და პარალელურ Accessibility ხედ. ჩადი შიგნით (დონე 2) პარსერის, `<head>`/SEO-ს, სემანტიკისა და ფორმების 3D-ში სანახავად.', 'Streaming HTML bytes construct the C++ DOM tree and parallel Accessibility tree inside the Renderer process.'),
    ['DOM C++ Object Tree', 'Streaming First-Flush', 'Level-2 World Inside ↗'],
    [
      ['HTML ერთადერთი შრეა, რომელიც ნაწილ-ნაწილ ჩამოსვლის დროსვე იხატება (Streaming) — მთელი ფაილის ლოდინი არ სჭირდება!', 'Browsers render HTML incrementally as chunks arrive over the wire without waiting for EOF!'],
      ['სწორი სემანტიკა უფასოდ გაძლევს კლავიატურის ნავიგაციას, სქრინრიდერის მხარდაჭერასა და SEO ინდექსაციას.', 'Native semantic elements provide keyboard accessibility and search indexing with zero JS.'],
      ['დააკლიკე ორჯერ HTML-ის მე-2 დონის 3D სამყაროში ჩასასვლელად!', 'Double-click to dive into the Level-2 HTML & DOM 3D World!'],
    ],
    [
      ['3,000+ DOM ელემენტი ერთ ეკრანზე ანელებს Style და Layout ფაზებს ყოველ კადრზე.', 'Bloated DOM trees (>3,000 nodes) slow down style recalculation and layout passes.'],
      ['ინტერაქტიული ელემენტების ერთმანეთში ჩადგმა (`<a>`-ში ჩასმული `<button>`) არღვევს HTML სპეციფიკაციას და კლიკებს.', 'Nesting `<button>` inside `<a>` violates HTML parsing rules and breaks assistive click targets.'],
    ],
    ['DevTools Elements & Accessibility', 'W3C Validator / Lighthouse'],
  ),
  'browser:css-node': node(
    bi('CSS პარსერი აგებს CSSOM-ს, ერწყმის DOM-ს Render Tree-დ, ითვლის Box/Flex/Grid კოორდინატებს და გადასცემს Display List-ს GPU Compositor-ს. ჩადი შიგნით (დონე 2) სრული ხატვის კონვეიერის სანახავად.', 'CSS rules compile into CSSOM, merge with DOM into the Render Tree, compute Flex/Grid geometry, and upload layers to the GPU.'),
    ['Render-Blocking CSSOM', 'Flexbox + Grid + @container', 'Level-2 World Inside ↗'],
    [
      ['ბრაუზერი არ ხატავს გვერდს CSS-ის ჩამოტვირთვამდე, რათა თავიდან აიცილოს შეუღებავი ტექსტის ციმციმი (FOUC).', 'CSS blocks initial paint intentionally to prevent jarring Flashes of Unstyled Content (FOUC).'],
      ['Design Tokens (`--bg`, `--accent`) აერთიანებს მთელ პროდუქტს და მყისიერად რთავს Dark/Light თემებს.', 'CSS Custom Properties power runtime theming and cohesive design systems natively.'],
      ['დააკლიკე ორჯერ CSS-ისა და GPU რენდერის მე-2 დონის 3D სამყაროში ჩასასვლელად!', 'Double-click to dive into the Level-2 CSS & Render Pipeline 3D World!'],
    ],
    [
      ['გიგანტური გამოუყენებელი CSS ფაილი აგვიანებს First Contentful Paint-ს მობილურ ქსელზე.', 'Shipping 500KB of unused CSS blocks First Contentful Paint on slow mobile connections.'],
      ['მძიმე `box-shadow` და `height` ანიმაცია იწვევს კადრების ვარდნას სუსტ ლეპტოპებზე.', 'Animating layout properties (`height`, `margin`) triggers costly CPU reflows every frame.'],
    ],
    ['DevTools Styles & Computed', 'CSS Coverage Tab'],
  ),
  'browser:js-node': node(
    bi('V8 ძრავა კომპილირებს JS-ს JIT მანქანურ კოდში და ერთ Main Thread-ს უზიარებს UI ხატვას Event Loop-ის მეშვეობით. ჩადი შიგნით (დონე 2) Call Stack-ის, Heap-ის, Event Loop-ისა და Web Workers-ის სანახავად.', 'V8 JIT-compiles JavaScript on the single Renderer Main Thread shared with UI painting, coordinated by the Event Loop.'),
    ['V8 Ignition + TurboFan', 'Single Main Thread + Workers', 'Level-2 World Inside ↗'],
    [
      ['კოდის დაყოფა (`import()` Code Splitting) ტვირთავს მხოლოდ იმ გვერდის JS-ს, რომელზეც მომხმარებელი ახლა იმყოფება.', 'Route-level `import()` code-splitting ships only the JS needed for the current screen.'],
      ['Sandbox იზოლაცია: ვებ-გვერდის JS-ს არ შეუძლია თვითნებურად წაიკითხოს შენი კომპიუტერის ფაილები მკაფიო File Picker დიალოგის გარეშე.', 'Browser JS runs inside a zero-trust sandbox without silent access to local disks or OS processes.'],
      ['დააკლიკე ორჯერ JavaScript-ისა და Event Loop-ის მე-2 დონის 3D სამყაროში ჩასასვლელად!', 'Double-click to dive into the Level-2 JavaScript & Event Loop 3D World!'],
    ],
    [
      ['2MB+ დაუყოფელი JS ბანდლის პარსინგს და გაშვებას ბიუჯეტურ Android ტელეფონზე 3+ წამი სჭირდება!', 'Parsing and executing multi-megabyte JS bundles stalls mid-range phones for seconds!'],
      ['გაუჭერელი Exception-ი აჩერებს მთელი სკრიპტის ინიციალიზაციას (White Screen of Death).', 'Uncaught startup exceptions halt app mounting without Error Boundaries.'],
    ],
    ['DevTools Console & Sources', 'Coverage & Bundle Analyzer'],
  ),
  'browser:webapp-node': node(
    bi('დეკლარაციული UI (`UI = f(state)`): React, TypeScript, Vite და Next.js გვერდს გარდაქმნის მკაცრად ტიპიზებულ კომპონენტთა ხედ ჭკვიანი ქეშირებითა და სერვერული სტრიმინგით. ჩადი შიგნით (დონე 2)!', 'Declarative component architecture (`UI = f(state)`) powered by TypeScript contracts, Vite, React Fiber, Query caching, and SSR/RSC.'),
    ['Component Composition', 'TypeScript + Query Cache', 'Level-2 World Inside ↗'],
    [
      ['კომპონენტური მიდგომა 50-კაციან გუნდს აძლევს საშუალებას ერთ აპზე იმუშაოს სტილებისა და DOM-ის დაჯახების გარეშე.', 'Encapsulated components let large teams evolve complex UIs without global DOM collisions.'],
      ['Optimistic UI მყისიერად აჩვენებს შედეგს ეკრანზე (მაგ. ლაიქს ან მესიჯს) სერვერის პასუხის მოსვლამდე!', 'Optimistic updates reflect user actions in 0ms while confirming asynchronously in the background.'],
      ['დააკლიკე ორჯერ React, TS & Next.js-ის მე-2 დონის 3D სამყაროში ჩასასვლელად!', 'Double-click to dive into the Level-2 Modern Web Apps (React & TS) 3D World!'],
    ],
    [
      ['Over-Engineering: მარტივი 2-გვერდიანი სავიზიტო საიტისთვის 400KB ფრეიმვორკისა და სტეიტ-მენეჯერის დამატება.', 'Pulling heavy SPA frameworks and global stores into a static brochure landing page.'],
      ['Hydration Mismatch სერვერისა და კლიენტის განსხვავებული დროის/რანდომის გამო.', 'SSR hydration mismatches caused by `Math.random()` or timezone-dependent `new Date()` during render.'],
    ],
    ['React DevTools Components', 'Next.js / Vite Build Stats'],
  ),
  'browser:cookies-cache': node(
    bi('ბრაუზერს აქვს მრავალშრიანი საცავი თითო Origin-ზე: Cookies (ავტომატურად იგზავნება HTTP ჰედერში), Web Storage (`localStorage`/`sessionStorage`), `IndexedDB` (სტრუქტურირებული ბაზა), `Cache API` და HTTP Disk Cache.', 'Browsers partition storage per Origin (Storage Partitioning): HTTP Cookies, synchronous Web Storage, async IndexedDB, and HTTP/Service-Worker Caches.'),
    ['HttpOnly + SameSite=Lax', 'IndexedDB Async GBs', '3rd-Party Cookie Partitioning'],
    [
      ['თანამედროვე ბრაუზერები ბლოკავს ან იზოლაციაში აქცევს Third-Party სარეკლამო ქუქიებს პრივატულობის დასაცავად.', 'Modern browsers partition third-party cookies by top-level site to prevent cross-site tracking.'],
      ['Auth სესიის ქუქის უნდა ჰქონდეს `HttpOnly; Secure; SameSite=Lax` ატრიბუტები CSRF და XSS დაცვისთვის.', 'Session cookies require `HttpOnly; Secure; SameSite=Lax` flags to mitigate XSS and CSRF.'],
      ['`Ctrl+Shift+R` (Hard Reload) აიძულებს ბრაუზერს გვერდი აუაროს ლოკალურ HTTP ქეშს დეველოპმენტის დროს.', 'Hard Reload (`Ctrl+Shift+R`) bypasses browser disk cache to verify fresh deployments.'],
    ],
    [
      ['4KB Cookie Limit: ქუქიში დიდი JSON-ის ჩაწერა ზრდის **ყველა** HTTP მოთხოვნის ჰედერს და `431 Request Header Fields Too Large`-ს იწვევს!', 'Stuffing data into cookies bloats every single HTTP request header until servers reject with `HTTP 431`!'],
      ['საჯარო კომპიუტერზე სესიის დატოვება (`Logout`-ის ან Incognito-ს გარეშე).', 'Staying logged in on shared lab/library browsers without Incognito mode.'],
    ],
    ['DevTools Application → Storage', 'Clear Site Data Inspector'],
  ),

  // ---- 7. CODE (5 nodes) ----
  'code:algorithm': node(
    bi('ალგორითმის ეფექტურობა იზომება დროისა და მეხსიერების ასიმპტოტური სირთულით (Big-O): $O(1)$ ჰეშ-ცხრილი, $O(\\log n)$ ორობითი ძებნა / B-Tree, $O(n \\log n)$ სორტირება, $O(n^2)$ ჩადგმული ციკლი.', 'Algorithmic scalability is governed by time and space complexity: O(1) hash maps, O(log n) binary search/trees, O(n log n) sorting, vs O(n²) nested scans.'),
    ['O(1) · O(log n) · O(n)', 'State Machines', 'Divide & Conquer'],
    [
      ['1,000,000 დალაგებულ ჩანაწერში ორობითი ძებნა (Binary Search) პასუხს პოულობს მაქსიმუმ 20 შედარებაში!', 'Binary search locates an item among 1,000,000 sorted records in at most 20 steps!'],
      ['UI-ს რთული მდგომარეობები (`idle → loading → success | error`) აღწერე Explicit State Machine-ით ბულეანების აჯაფსანდალის ნაცვლად.', 'Model async flows as explicit finite state machines rather than conflicting boolean flags (`isLoading && isError`).'],
      ['Debounce / Throttle ზღუდავს ძებნის ან სქროლის ფუნქციის ზედმეტ გამოძახებას.', 'Debouncing search inputs avoids firing 15 redundant calculations per typed word.'],
    ],
    [
      ['Off-by-One (`<=` vs `<`) და ცარიელი მასივის (`[]`) გამოტოვება — ყველაზე ხშირი ლოგიკური ბაგი.', 'Off-by-one boundary conditions and empty-list edge cases cause classic runtime failures.'],
      ['უსასრულო რეკურსია საბაზისო პირობის (Base Case) გარეშე ავსებს Call Stack-ს (`Maximum call stack size exceeded`).', 'Recursion without a guaranteed base case blows the Call Stack immediately.'],
    ],
    ['Console.time / Benchmark.js', 'Statechart / Flowchart Sketch'],
  ),
  'code:languages': node(
    bi('ენები იყოფა AOT კომპილირებად (Rust, Go, C++ → პირდაპირი მანქანური ბინარი GC-ს გარეშე ან მსუბუქი Runtime-ით) და Managed JIT გარემოებად (JS/TS V8-ზე, C# CLR-ზე, Java JVM-ზე, Python). WebAssembly (WASM) ბრაუზერში უშვებს Rust/C++ კოდს თითქმის ნეიტივ სიჩქარით!', 'Languages span AOT native binaries (Rust, C++, Go) and managed JIT runtimes (JS/V8, C#, JVM, Python), bridged inside browsers via WebAssembly (WASM).'),
    ['Lexer → AST → IR → Native', 'AOT vs Profiling JIT', 'WebAssembly (WASM)'],
    [
      ['არ არსებობს „საუკეთესო ენა“ — არსებობს ამოცანისთვის შესაფერისი ეკოსისტემა და Runtime Trade-off.', 'Languages are trade-off tools: UI/Web → TS/JS, ML/Data → Python, Systems/Engines → Rust/C++, Enterprise/Cloud → Go/C#/Java.'],
      ['AST (Abstract Syntax Tree) არის ის ხე, რომლითაც მუშაობს Prettier, ESLint, TypeScript და esbuild (ეს აპიც esbuild-ით წამის მეათედში იკვრება!).', 'Tools like TypeScript, ESLint, and esbuild transform code as structured AST trees in milliseconds!'],
      ['კონცეფციები (ცვლადი, ფუნქცია, მოდული, ასინქრონულობა, ტიპი) ყველა თანამედროვე ენაში გადადის.', 'Core abstractions (types, modules, async I/O, immutability) transfer seamlessly across languages.'],
    ],
    [
      ['Dynamic Type Coercion (`"5" + 1 === "51"` JS-ში) მკაცრი ტიპებისა და `===`-ის გარეშე.', 'Implicit type coercion (`"5" + 1 === "51"`) corrupts math without strict `===` and TypeScript.'],
      ['მოძველებული Dependency-ების ჯაჭვი (Supply-Chain Risk `node_modules`-ში).', 'Pulling dozens of unmaintained micro-dependencies increases bundle size and supply-chain risk.'],
    ],
    ['AST Explorer (astexplorer.net)', 'esbuild / Vite'],
  ),
  'code:bugs-test': node(
    bi('ხარისხის ინჟინერია აერთიანებს პრევენციას (Static Types, Linting), ავტომატურ ვერიფიკაციას (Unit, Integration, Playwright E2E, Visual Regression) და Production Observability-ს (Error Tracking, RUM Vitals, Structured Logs).', 'Quality engineering layers static verification, automated behavioral tests, and production observability (Sentry, Source Maps, RUM Core Web Vitals).'),
    ['Unit · Integration · E2E', 'Reproducible Bug Report', 'Error Boundaries + Sentry'],
    [
      ['კარგი ტესტი ამოწმებს **ქცევას** (რას ხედავს და აკეთებს მომხმარებელი) და არა შიდა ცვლადების სახელებს.', 'Resilient tests assert user-observable behavior rather than fragile internal implementation details.'],
      ['დებუგინგის მეცნიერული მეთოდი: 1) სტაბილურად გაიმეორე ბაგი, 2) გაანახევრე საძიებო სივრცე (Binary Isolation), 3) დაწერე ტესტი, რომელიც ბაგს იჭერს, 4) გაასწორე.', 'Scientific debugging: reproduce reliably → bisect the search space → write a failing regression test → fix.'],
      ['Error Boundary იჭერს ერთი ვიჯეტის შეცდომას ისე, რომ მთელი დანარჩენი ეკრანი მუშაობას აგრძელებს.', 'UI Error Boundaries isolate widget crashes so the rest of the application stays usable.'],
    ],
    [
      ['Flaky Tests (`setTimeout(1000)` ლოდინი რეალური მდგომარეობის შემოწმების ნაცვლად) აჩვევს გუნდს წითელი CI-ს იგნორირებას.', 'Hardcoded `sleep(1000)` timers create flaky CI tests that erode team trust.'],
      ['`console.log` დებაგი Production-ში Source Maps-ისა და სტრუქტურირებული Error Tracking-ის ნაცვლად.', 'Shipping without private Source Maps leaves production stacktraces unreadable (`a.b is not a function`).'],
    ],
    ['Debugger Breakpoints', 'Vitest + Playwright Trace Viewer'],
  ),
  'code:git-team': node(
    bi('Git არის Content-Addressable DAG (Directed Acyclic Graph): ყოველი Commit არის მთელი პროექტის კრიპტოგრაფიულად ჰეშირებული სნაპშოტი მშობელ Commit-ზე ბმულით, ხოლო Branch — უბრალოდ 41-ბაიტიანი მოძრავი მაჩვენებელი!', 'Git is a content-addressed Directed Acyclic Graph (DAG) of immutable snapshots; a branch is simply a lightweight 41-byte pointer to a commit hash!'),
    ['Git Commit DAG', 'UX Research → Wireframe → PR', 'Protected `main` Branch'],
    [
      ['პატარა, ფოკუსირებული Pull Request-ები (<300 ხაზი) 5-ჯერ უკეთ მოწმდება და იშვიათად იწვევს Merge Conflict-ს.', 'Small focused PRs (<300 lines) receive thorough architectural review and rarely conflict.'],
      ['Design Thinking (Empathize → Define → Prototype → Test) ზოგავს კვირების უსარგებლო კოდის წერას.', 'Validating a 30-minute wireframe with real users saves weeks of engineering the wrong feature.'],
      ['`git bisect` ორობითი ძებნით 1000 კომიტში 10 ნაბიჯში პოულობს ზუსტად რომელმა ცვლილებამ გააფუჭა ფუნქცია!', '`git bisect` binary-searches 1,000 commits in ~10 steps to pinpoint the exact breaking commit!'],
    ],
    [
      ['Long-Lived Diverged Branch: 2 თვის განმავლობაში `main`-თან შეუერთებელი ბრენჩი იწვევს მტკივნეულ Merge ჯოჯოხეთს.', 'Month-long unmerged branches drift apart and trigger massive merge-conflict pain.'],
      ['`.gitignore`-ის დავიწყება და `node_modules`-ის ან `.env` საიდუმლო გასაღებების რეპოზიტორიაში ატვირთვა.', 'Committing `.env` secrets or gigabytes of `node_modules` due to a missing `.gitignore`.'],
    ],
    ['git status / diff / log --graph', 'Figma + GitHub PR Checks'],
  ),
  'code:projects-hub': node(
    bi('7 დამოუკიდებელი, ნულოვანი გარე სერვერის მქონე ვებ-აპლიკაცია, რომელიც აჩვენებს State-ის მართვას, თამაშის ციკლს (`requestAnimationFrame`), LocalStorage პერსისტენტობას, CSS ცვლადების თემებსა და DOM ივენთების არქიტექტურას.', '7 self-contained live applications demonstrating state loops, `requestAnimationFrame` game ticks, persistent storage, theme tokens, and clean event delegation.'),
    ['State → Render Loop', 'Zero-Dependency Sandbox', '7 Live Apps'],
    [
      ['ნებისმიერი მინი-პროექტი დაშალე 3 ნაწილად: 1) სუფთა მონაცემთა State, 2) State-ის შემცვლელი Action ფუნქციები, 3) ეკრანზე დამხატავი Render ფუნქცია.', 'Structure every app cleanly into: 1) Data State, 2) Pure State Transitions, 3) UI Render projection.'],
      ['ლექციაზე გახსენი პროექტი და დასვი კითხვა: „სად ცხოვრობს აქ მონაცემი და რა ხდება ერთ კლიკზე?“', 'Use each playable mini-app in class by asking: "Where does state live here, and what mutates on click?"'],
      ['თამაშებში (Snake, Memory, Tic-Tac-Toe) ლოგიკა სრულად გამიჯნულია HTML/CSS ვიზუალისგან.', 'Game rules stay decoupled from DOM rendering so visuals can be restyled freely.'],
    ],
    [
      ['DOM-ის გამოყენება მონაცემთა ბაზად (ქულის წაკითხვა `innerText`-იდან ცვლადის ნაცვლად).', 'Reading application state back out of DOM `innerText` instead of maintaining a clean JS state model.'],
      ['ორმაგი სწრაფი კლიკის დაუბლოკაობა ბარათების/სვლების ანიმაციის დროს.', 'Forgetting input-lock flags during flip animations, allowing rapid double-clicks to corrupt game state.'],
    ],
    ['Embedded Live Runner', 'F12 Inspector on Mini-Apps'],
  ),

  // ---- 8. AI (5 nodes) ----
  'ai:training': node(
    bi('წვრთნა იყოფა 3 სტადიად: 1) Pre-training ტრილიონობით ტოკენზე (Next-Token Cross-Entropy Loss + Backpropagation + AdamW ათასობით H100/TPU-ზე); 2) Supervised Instruction Tuning (SFT); 3) RLHF / RLVR (ადამიანურ უპირატესობებსა და შემოწმებად ამოცანებზე გასწორება).', 'Frontier training runs three stages: massive self-supervised Pre-training via backpropagation, Instruction SFT, and RLHF/RLVR alignment on verifiable reasoning tasks.'),
    ['Pre-Train → SFT → RLHF/RLVR', 'BF16 / FP8 Weights', 'Knowledge Cutoff'],
    [
      ['მოდელის „წონები“ (Weights — მაგ. 70 მილიარდი რიცხვი) გაწვრთნის შემდეგ გაყინულია — ჩატის დროს მოდელი თავის წონებს არ ცვლის!', 'Trained model weights are frozen during chat — per-session memory lives purely inside your Context Window!'],
      ['RLVR (შემოწმებად კოდსა და მათემატიკაზე ვარჯიში) ასწავლის მოდელს შეცდომის პოვნასა და თვითკორექციას ფიქრის დროს.', 'Reinforcement learning on verifiable code/math teaches models multi-step self-correction.'],
      ['Data Quality > Data Quantity: სუფთა, კარგად სტრუქტურირებული სასწავლო მასალა ჯობნის ტრილიონ ნაგავ ტექსტს.', 'Curated high-signal datasets dramatically outperform raw noisy web scrapes.'],
    ],
    [
      ['Knowledge Cutoff: მოდელმა არ იცის გუშინ გამოსული ბიბლიოთეკის ახალი API, თუ დოკუმენტაცია კონტექსტში არ მიაწოდე.', 'Models default to pre-cutoff API versions unless you supply current docs in context.'],
      ['Training Data Bias: ინტერნეტში გავრცელებული ძველი ანტი-პატერნები (მაგ. მოძველებული კოდი) ხშირად მეორდება AI-ს პირველ დრაფტში.', 'Models mirror common legacy boilerplate from public repos unless guided toward modern idioms.'],
    ],
    ['Model Cards & Benchmarks', 'Context Docs Injection'],
  ),
  'ai:tokens': node(
    bi('Byte-Pair Encoding (BPE) ყოფს ტექსტს ხშირ ნაწილებად (~100k–250k ლექსიკონი). თითო ტოკენი იღებს $d$-განზომილებიან ვექტორს (მაგ. 4096 float), სადაც კოსინუსური სიახლოვე სემანტიკურ მსგავსებას ასახავს (ამავე პრინციპით მუშაობს Vector Search!).', 'Byte-Pair Encoding maps text into ~200k subword IDs projected into high-dimensional embedding vectors where geometric cosine proximity captures semantic meaning.'),
    ['~200k BPE Vocabulary', 'Cosine Similarity Vectors', 'Context Window RAM'],
    [
      ['ქართული და არალათინური დამწერლობა საშუალოდ მეტ ტოკენს იკავებს თითო სიტყვაზე, ვიდრე ინგლისური — თუმცა თანამედროვე მრავალენოვან ტოკენაიზერებში სხვაობა შემცირდა.', 'Non-Latin scripts typically consume more subword tokens per word than English ASCII text.'],
      ['Embeddings საშუალებას გაძლევს ააწყო სემანტიკური ძებნა (ეძებს აზრით და არა მხოლოდ ზუსტი სიტყვის დამთხვევით!).', 'Text embeddings power semantic vector search that matches meaning rather than exact keywords!'],
      ['კარგად სტრუქტურირებული Markdown / XML ტეგები ეხმარება მოდელს ზუსტად გაარჩიოს ინსტრუქცია და მონაცემი.', 'Clean headings and delimiters (`<context>`, markdown blocks) sharpen attention accuracy.'],
    ],
    [
      ['უზარმაზარი `package-lock.json` ან ბინარული ლოგის ჩაყრა ავსებს Context Window-ს უსარგებლო ტოკენებით.', 'Dumping lockfiles or minified bundles burns tens of thousands of context tokens on noise.'],
      ['Character-Level ამოცანები (მაგ. ასოების დათვლა სიტყვაში) ტოკენიზაციის გამო LLM-ს ბუნებრივად უჭირს კოდის გარეშე.', 'Subword tokenization obscures raw character counts unless the model uses code/reasoning steps.'],
    ],
    ['Tiktoken / Tokenizer Playground', 'pgvector Semantic Search'],
  ),
  'ai:neural-gpu': node(
    bi('ყოველი ახალი ტოკენის გენერაციისას სრულდება Forward Pass ათობით Transformer ბლოკში (`Multi-Head Attention + SwiGLU MLP`). ინფერენსი ხშირად შეზღუდულია GPU მეხსიერების გამტარობით (Memory-Bandwidth Bound — HBM3e ~3–8 TB/s), რადგან ყველა წონა თავიდან იკითხება ყოველ ტოკენზე!', 'Autoregressive token decoding reads tens of gigabytes of weights per token, making LLM speed largely bound by GPU HBM memory bandwidth (3–8 TB/s) and KV-Cache efficiency.'),
    ['Q·Kᵀ / √d Attention', 'KV-Cache in GPU VRAM', 'Temperature & Top-P'],
    [
      ['`temperature = 0` ირჩევს ყველაზე მაღალი ალბათობის ტოკენს (კარგია კოდისა და კლასიფიკაციისთვის); მაღალი ტემპერატურა ზრდის კრეატიულ მრავალფეროვნებას.', 'Low temperature favors deterministic precision for code/JSON; higher temperature increases creative variety.'],
      ['Prompt Caching იმახსოვრებს საერთო System Prompt-ის KV-Cache-ს GPU-ზე — აიაფებს და აჩქარებს პირველ ტოკენს (TTFT) 5-ჯერ!', 'Prefix KV-Caching reuses computed system-prompt tensors, slashing Time-To-First-Token!'],
      ['Speculative Decoding იყენებს პატარა მოდელს რამდენიმე ტოკენის წინასწარ გამოსაცნობად და დიდ მოდელს — ერთბაშად დასადასტურებლად.', 'Speculative decoding drafts multiple tokens cheaply and verifies them in parallel on the large model.'],
    ],
    [
      ['უკონტროლო Max Tokens / ფიქრის ციკლი ზრდის ლატენტობას სინქრონულ HTTP მოთხოვნაში — ყოველთვის გამოიყენე Streaming!', 'Waiting synchronously for 2,000 generated tokens times out HTTP proxies — always stream tokens via SSE!'],
      ['KV-Cache VRAM Exhaustion გრძელ პარალელურ სესიებზე აგდებს GPU გამტარობას.', 'Long-context concurrent sessions exhaust GPU HBM KV-cache memory rapidly.'],
    ],
    ['TTFT & Tokens/sec Telemetry', 'SSE Stream Inspector'],
  ),
  'ai:hallucination': node(
    bi('მოდელი ოპტიმიზებულია მომდევნო სავარაუდო ტოკენის გამოსაცნობად და არა ჩაშენებული ჭეშმარიტების ბაზის შესამოწმებლად. როცა ცოდნა ბუნდოვანია, ის აგრძელებს სტატისტიკურად დამაჯერებელ ტექსტს. გამოსავალია Grounding: RAG + Tool Execution + Citations.', 'Next-token likelihood rewards fluent plausibility even when parametric recall is uncertain; grounding binds outputs to retrieved documents, compilers, and search tools.'),
    ['RAG Retrieval Grounding', 'Compiler / Test Verification', 'Citation Checks'],
    [
      ['მიეცი მოდელს უფლება თქვას „ამ დოკუმენტში ეს ინფორმაცია არ წერია“ — ეს მკვეთრად ამცირებს გამოგონებას!', 'Explicitly instructing "Say unknown if not supported by the provided text" cuts fabrication sharply!'],
      ['კოდში საუკეთესო ჰალუცინაციის ფილტრია TypeScript კომპილატორი და ავტომატური ტესტის გაშვება (Agentic Loop).', 'Running `tsc` and unit tests in an agent loop catches hallucinated APIs automatically.'],
      ['ციფრები, თარიღები, კანონები და სამედიცინო/ფინანსური მონაცემები ყოველთვის გადაამოწმე პირველწყაროში.', 'Always verify citations, legal clauses, URLs, and numerical claims against primary sources.'],
    ],
    [
      ['Fake Citation / Dead URL: მოდელმა შეიძლება შეადგინოს რეალურის მსგავსი, მაგრამ არარსებული ბმული ან სტატიის სათაური.', 'Plausible-looking fabricated URLs or academic paper titles generated without live web search.'],
      ['Sycophancy (დათანხმების ტენდენცია): თუ კითხვაში შეცდომას ჩადებ („რატომ ჯობია X...“), მოდელი შეიძლება არასწორ ვარაუდს დაეთანხმოს — დასვი ნეიტრალური კითხვა!', 'Leading questions trigger sycophantic agreement — ask neutrally ("Compare X and Y with trade-offs").'],
    ],
    ['RAG Citation Verifier', 'Automated Fact/Code Checks'],
  ),
  'ai:human-ai': node(
    bi('ინჟინერიის ევოლუცია: პერფობარათები → ასემბლერი → C → მაღალი დონის ფრეიმვორკები → AI აგენტები. აბსტრაქციის ყოველი ახალი საფეხური აუქმებს მექანიკურ რუტინას და აძლიერებს იმ ადამიანს, ვისაც ესმის სისტემის არქიტექტურა და მიზანი.', 'Every leap in computing abstraction (Assembler → C → Web Frameworks → AI Agents) automates mechanical syntax while multiplying the impact of architectural clarity.'),
    ['System Design Vision', 'Spec → Generate → Verify', 'Human Accountability'],
    [
      ['სამუშაო ფორმულა: 1) დაწერე მკაფიო არქიტექტურული გეგმა და საზღვრები, 2) დააგენერირებინე და დაყავი მცირე ნაბიჯებად, 3) შეამოწმე ტესტებითა და ცოცხალი გაშვებით.', 'High-leverage workflow: 1) Architect clear specs, 2) Generate in small verifiable slices, 3) Audit edge cases & UX.'],
      ['როცა იცი როგორ მუშაობს Event Loop, ქსელი, ბაზა და უსაფრთხოება, 10 წამში ხვდები სად ცდება AI და როგორ დაუსვა ზუსტი ამოცანა!', 'Mental models of hardware, networks, and runtimes let you spot subtle AI architectural flaws in seconds!'],
      ['პასუხისმგებლობა პროდუქტის ხარისხზე, ეთიკასა და მომხმარებლის უსაფრთხოებაზე ყოველთვის ადამიანს ეკუთვნის.', 'Accountability for user safety, product taste, and production reliability always rests with humans.'],
    ],
    [
      ['Vibe-Coding Without Architecture: გაუაზრებლად დაგროვილი 20,000 ხაზი კოდი, რომლის შეცვლა და დებაგი აღარავის შეუძლია.', 'Unstructured "vibe-coded" spaghetti collapsing under its own weight once real users hit edge cases.'],
      ['Skill Atrophy: საბაზისო მენტალური მოდელების არცოდნისას დეველოპერი ვერ არჩევს უსაფრთხო კოდს საშიში ხვრელისგან.', 'Without foundational system mental models, operators cannot tell secure architecture from a ticking time bomb.'],
    ],
    ['Architecture Decision Records (ADR)', 'Interactive 3D System Mental Models'],
  ),

  // ---- 9. SECURITY (4 nodes) ----
  'security:https-lock': node(
    bi('TLS 1.3 Handshake სრულდება 1 RTT-ში: სერვერი აჩვენებს CA-ს მიერ ხელმოწერილ X.509 სერტიფიკატს, მხარეები Elliptic-Curve Diffie-Hellman (ECDHE)-ით ათანხმებენ ერთჯერად სესიის გასაღებს და მთელ ნაკადს შიფრავენ AES-256-GCM ან ChaCha20-Poly1305-ით.', 'TLS 1.3 completes in 1-RTT: verifying the server’s X.509 certificate chain, deriving ephemeral ECDHE keys (Forward Secrecy), and authenticating traffic with AES-GCM/ChaCha20.'),
    ['1-RTT TLS 1.3', 'ECDHE Forward Secrecy', 'HSTS Preload'],
    [
      ['Forward Secrecy: სერვერის მთავარი გასაღები რომც მოიპარონ 2 წლის შემდეგ, დღეს ჩაწერილ დაშიფრულ ტრაფიკს მაინც ვერავინ გახსნის!', 'Ephemeral ECDHE keys guarantee past recorded traffic stays undecryptable even if a server key leaks years later!'],
      ['`Strict-Transport-Security` (HSTS) ასწავლის ბრაუზერს, რომ ამ დომენზე დაუშიფრავი HTTP-თი არასოდეს შევიდეს.', 'HSTS headers force browsers to upgrade every future connection to HTTPS automatically.'],
      ['Let’s Encrypt უფასოდ და ავტომატურად გასცემს TLS სერტიფიკატებს ნებისმიერი საიტისთვის.', 'Automated ACME/Let’s Encrypt certificates make HTTPS universal and free across the web.'],
    ],
    [
      ['Expired Certificate: სერტიფიკატის 90-დღიანი ვადის გასვლისას ბრაუზერი მთელ ეკრანზე წითელ გაფრთხილებას აგდებს და ბლოკავს შესვლას.', 'Forgetting auto-renewal on 90-day certificates takes your entire site offline behind browser security walls.'],
      ['TLS Termination Misconfig: Load Balancer-ის უკან დაუცველ საჯარო ქსელში ღია HTTP-ით გადაცემა.', 'Forwarding traffic unencrypted across untrusted networks behind a misconfigured proxy.'],
    ],
    ['DevTools Security Panel', 'SSL Labs Server Test'],
  ),
  'security:passwords-2fa': node(
    bi('სერვერი პაროლს ინახავს მხოლოდ მარილდამატებული (Salted) ნელი ჰეშის სახით (`Argon2id` — განზრახ მოითხოვს RAM-სა და CPU-ს, რომ GPU-ებით მილიარდობით ვარიანტის გადარჩევა შეუძლებელი გახდეს). WebAuthn Passkeys კი საერთოდ აქრობს გაზიარებულ პაროლს ასიმეტრიული კრიპტოგრაფიით.', 'Servers hash passwords with memory-hard `Argon2id` + per-user random salts to defeat GPU cracking, while WebAuthn Passkeys replace shared secrets with hardware-bound keypairs.'),
    ['Argon2id Memory-Hard Hash', 'TOTP RFC 6238 / Passkeys', 'Zero Password Reuse'],
    [
      ['ენთროპია: 16-სიმბოლოიანი შემთხვევითი პაროლი ან 4-სიტყვიანი ფრაზა ტრილიონჯერ უფრო გამძლეა, ვიდრე რთული, მაგრამ მოკლე 8-სიმბოლოიანი პაროლი.', 'Length beats complexity: a 16+ char Password-Manager credential or 4-word passphrase resists brute force completely.'],
      ['Password Manager-ს კიდევ ერთი ფარული სუპერძალა აქვს: ის **არ ჩაგიწერს** პაროლს ყალბ ფიშინგ-დომენზე, რადგან დომენი ზუსტად არ ემთხვევა!', 'Password Managers double as phishing detectors — they refuse to autofill on lookalike fake domains!'],
      ['Backup Recovery კოდები შეინახე უსაფრთხოდ ტელეფონის დაკარგვის შემთხვევისთვის.', 'Store offline 2FA recovery codes safely in case your phone is lost or damaged.'],
    ],
    [
      ['MD5 / SHA-256 მარილის გარეშე პაროლებისთვის: თანამედროვე GPU წამში 20+ მილიარდ SHA-256-ს ითვლის!', 'Never hash passwords with fast raw SHA-256/MD5 — GPUs crack billions per second without Argon2id/bcrypt!'],
      ['MFA Fatigue Attack: თავდამსხმელი 50-ჯერ აგზავნის Push დადასტურებას, სანამ მომხმარებელი შეწუხებული არ დააჭერს `Approve`-ს.', 'Push-notification bombing tricks tired users into tapping Approve — require number-matching or Passkeys.'],
    ],
    ['Bitwarden / 1Password / iCloud Keychain', 'haveibeenpwned.com'],
  ),
  'security:phishing': node(
    bi('თავდამსხმელები იყენებენ დომენის შენიღბვას (Subdomain tricks: `tbc.ge.login-check.ru`, IDN Punycode homographs), OAuth თანხმობის ხაფანგებსა და AI ხმის/ტექსტის კლონირებას, რათა მსხვერპლმა თავად გადასცეს სესია ან კოდი.', 'Attackers weaponize subdomain confusion (`bank.ge.verify-now.net`), Punycode homographs, reverse-proxy session theft (AiTM), and AI-crafted urgency.'),
    ['Registrable Domain Check', 'Passkey Domain Binding', 'Out-of-Band Verification'],
    [
      ['დომენი იკითხება **მარჯვნიდან მარცხნივ** პირველ `/` ნიშნამდე: `bank.ge.evil.com`-ის ნამდვილი მფლობელია `evil.com` და არა `bank.ge`!', 'Read domains right-to-left before the first `/`: `bank.ge.evil.com` belongs to `evil.com`!'],
      ['ფინანსური ან სასწრაფო მოთხოვნა ნაცნობისგანაც კი გადაამოწმე მეორე, დამოუკიდებელი არხით (პირდაპირ ნაცნობ ნომერზე დარეკვით).', 'Verify unexpected urgent transfer requests via a separate trusted phone call.'],
      ['სერვერის მხარეს DMARC (`p=reject`) ბლოკავს შენი კომპანიის დომენის სახელით ყალბი წერილების გაგზავნას.', 'Strict `DMARC p=reject` policies stop attackers from spoofing your organization’s email domain.'],
    ],
    [
      ['Session Hijacking (Cookie Stealer): მოპარული სესიის ქუქით თავდამსხმელი შედის პაროლისა და 2FA-ს გავლის გარეშეც.', 'Malware stealing live browser session cookies bypasses login altogether — log out & revoke sessions immediately.'],
      ['QR-Code Phishing (Quishing): ყალბი QR სტიკერი გადახდის ტერმინალზე ან წერილში.', 'Malicious QR codes redirect mobile browsers where full domain bars are harder to inspect.'],
    ],
    ['URL Domain Parser', 'Account Active Sessions Audit'],
  ),
  'security:malware': node(
    bi('მავნე კოდი ვრცელდება Trojan ინსტალერებით, Office მაკროებით, ბრაუზერის მავნე გაფართოებებითა (Extensions) და Supply-Chain პაკეტებით. თანამედროვე დაცვა ეყრდნობა Code Signing-ს, OS SmartScreen/Gatekeeper-სა და EDR ქცევით ანალიზს.', 'Malware spreads via trojanized pirated installers, rogue browser extensions, and supply-chain packages, countered by OS code signing, sandboxing, and behavioral EDR.'),
    ['Code Signing + SmartScreen', 'Browser Extension Permissions', 'Immutable Backups'],
    [
      ['ბრაუზერის გაფართოებას (`Extension`) უფლებით „Read and change all your data on all websites“ შეუძლია წაიკითხოს ყველა გვერდი და პაროლი — დააყენე მხოლოდ სანდო მინიმუმი!', 'Browser extensions granted `<all_urls>` can read every page you visit — keep extensions minimal and trusted!'],
      ['Ransomware-ისგან ერთადერთი 100%-იანი დაცვაა გამორთული გარე დისკის ან Immutable Cloud-ის ბექაფი + სწრაფი OS განახლებები.', 'Offline / immutable versioned backups + automatic OS updates neutralize ransomware extortion.'],
      ['დეველოპმენტში შეამოწმე ახალი npm პაკეტის სახელი (Typosquatting: `reeact` vs `react`) და Lockfile.', 'Double-check package names before `npm install` to avoid typosquatted postinstall scripts.'],
    ],
    [
      ['Pirated / Cracked Software: „უფასო გამტეხი“ (`crack.exe`) ითხოვს ანტივირუსის გამორთვას და თვითონვე აყენებს Infostealer-ს.', 'Cracked software installers ask users to disable Defender directly to install credential-stealing trojans.'],
      ['Fake CAPTCHA ("დააჭირე Win+R და ჩასვი ბრძანება"): ბრაუზერიდან მომხმარებელს თავისივე ხელით აშვებინებს მავნე PowerShell სკრიპტს!', 'Fake browser CAPTCHAs tricking users into pressing `Win+R` and pasting a malicious PowerShell command!'],
    ],
    ['Windows Security / XProtect', 'Autoruns / Extension Audit'],
  ),

  // ---- 10. LEVEL 2: HTML (5 nodes) ----
  'html:parser': node(
    bi('HTML5 სპეციფიკაცია ზუსტად აღწერს შეცდომების აღდგენასაც კი (Error Tolerance). სტრიმინგ ტოკენაიზერი პარალელურად ამუშავებს Speculative Preload Scanner-ს, რომ ქსელის არხი არასოდეს გაჩერდეს.', 'The HTML5 tokenizer runs a deterministic error-recovering state machine paired with a speculative Preload Scanner queuing early network fetches.'),
    ['HTML5 State Machine', 'Speculative Preload', '`defer` / `type="module"`'],
    [
      ['`<script type="module">` ავტომატურად `defer` რეჟიმში მუშაობს და არ ბლოკავს HTML-ის დახატვას.', 'ES Modules (`type="module"`) defer execution automatically without blocking HTML parsing.'],
      ['SSR Streaming (`renderToPipeableStream`) პირველ წამშივე უგზავნის `<head>`-სა და ჩარჩოს ბრაუზერს, სანამ ბაზის ნელი ნაწილი მზადდება.', 'Streaming SSR flushes `<head>` and shell HTML immediately so assets start downloading while DB queries finish.'],
      ['`<!DOCTYPE html>` რთავს Standards Mode-ს (მის გარეშე ბრაუზერი გადადის 1999 წლის Quirks Mode-ში!).', 'Omitting `<!DOCTYPE html>` drops layout engines into legacy 1999 Quirks Mode!'],
    ],
    [
      ['`<script src="...">` `<head>`-ში `defer`-ის გარეშე აჩერებს მთელ პარსერს ქსელის RTT-ის განმავლობაში.', 'Synchronous `<head>` scripts halt DOM construction for hundreds of milliseconds.'],
      ['არასწორად ჩადგმული `<p><div>...</div></p>` იწვევს პარსერის მიერ ტეგების ავტომატურ გახლეჩას და React Hydration შეცდომას!', 'Invalid `<p><div>` nesting forces the HTML parser to auto-close `<p>`, crashing React SSR hydration!'],
    ],
    ['Performance → Parse HTML Track', 'nu Html Checker'],
  ),
  'html:head': node(
    bi('`<head>` მართავს კოდირებას (პირველ 1024 ბაიტში `<meta charset="UTF-8">`), მობილურ Viewport სკალირებას, Resource Hints-ს (`preconnect`, `preload`), Canonical SEO ინდექსაციას, JSON-LD სქემასა და CSP უსაფრთხოების პოლიტიკას.', '`<head>` configures early UTF-8 byte decoding, viewport geometry, `preconnect`/`preload` network hints, canonical URLs, OpenGraph cards, and CSP headers.'),
    ['charset in First 1KB', 'preconnect / preload', 'Open Graph + JSON-LD'],
    [
      ['`<link rel="preconnect">` გამოიყენე მხოლოდ 1–2 კრიტიკულ დომენზე (API / Fonts), რომ ზედმეტი სოკეტები არ გახსნა.', 'Limit `preconnect` to 1–2 critical origins; over-preconnecting wastes CPU and sockets.'],
      ['უნიკალური `<title>`, `<meta name="description">` და `og:image` (1200×630) განსაზღვრავს როგორ გამოჩნდება ბმული Google-სა და ჩატებში.', 'Unique titles and 1200×630 `og:image` cards drive click-through across search and messaging apps.'],
      ['`<link rel="canonical">` იცავს SEO-ს დუბლირებული `?utm_source=...` ბმულებისგან.', 'Canonical link tags consolidate search ranking across duplicate tracking query URLs.'],
    ],
    [
      ['`maximum-scale=1, user-scalable=no` უკრძალავს მხედველობადაქვეითებულ მომხმარებელს ტექსტის გადიდებას (WCAG დარღვევა).', 'Blocking pinch-to-zoom (`user-scalable=no`) fails WCAG accessibility guidelines.'],
      ['ყველა ფონტისა და სურათის `preload`-ზე დაყენება ახშობს მართლა კრიტიკულ CSS/LCP რესურსს.', 'Preloading too many assets starves actual critical-path CSS and hero content.'],
    ],
    ['Rich Results Test', 'Social Share Preview Inspector'],
  ),
  'html:dom': node(
    bi('DOM კვანძები ცხოვრობს ბრაუზერის C++ მეხსიერებაში (Blink/WebKit), ხოლო JS მათ უკავშირდება V8 Bindings ხიდით. Event Bubbling & Capturing საშუალებას იძლევა 1 მშობელ ლისენერზე დავიჭიროთ 1000 შვილი ელემენტის კლიკი (Event Delegation).', 'DOM nodes reside in native C++ Blink/WebKit memory bridged to V8; event propagation (Capture → Target → Bubble) enables O(1) event delegation.'),
    ['C++ ↔ V8 Bridge', 'Capture / Bubble Delegation', 'DocumentFragment / Virtualize'],
    [
      ['Event Delegation (`list.addEventListener("click", e => e.target.closest("button"))`) ზოგავს ასობით ცალკე ლისენერს.', 'Event delegation with `.closest()` handles dynamic lists cleanly with one listener.'],
      ['`<table>` გამოიყენე ნამდვილი ცხრილური მონაცემებისთვის `<thead>`, `<th scope="col">` და `<caption>`-ით.', 'Reserve `<table>` with proper `<th scope>` headers for genuine tabular datasets.'],
      ['დიდი DOM განახლებები დააჯგუფე ერთად (`DocumentFragment` ან ფრეიმვორკის Batch), რომ ბრაუზერმა ერთხელ დახატოს.', 'Batch DOM insertions together so style and layout run once per frame.'],
    ],
    [
      ['`innerHTML += ...` ციკლში ანადგურებს და თავიდან ქმნის ყველა არსებულ DOM შვილს, აქრობს input ფოკუსსა და ლისენერებს!', '`el.innerHTML += row` inside a loop re-parses the entire container and wipes child event listeners!'],
      ['10,000+ DOM კვანძის ერთდროულად დახატვა ვირტუალიზაციის გარეშე ახრჩობს მობილურ CPU-ს.', 'Mounting 10,000+ live DOM rows without windowing degrades scrolling and style recalc severely.'],
    ],
    ['DevTools DOM Breakpoints', 'querySelector / Elements Tree'],
  ),
  'html:semantic': node(
    bi('ბრაუზერი სემანტიკურ ტეგებს თარგმნის OS-ის Accessibility API-ში (UIAutomation Windows-ზე, NSAccessibility macOS-ზე): `<nav>` ხდება Landmark, `<h1>–<h6>` — სარჩევი, `<button>` — ფოკუსირებადი Role+Name+State ობიექტი.', 'Browsers project semantic HTML into platform Accessibility APIs (landmarks, heading outlines, and interactive role/name/state nodes).'),
    ['Landmarks: header/nav/main', 'Heading Hierarchy h1→h2→h3', 'Keyboard Focus Ring'],
    [
      ['სქრინრიდერის მომხმარებლები გვერდს კითხულობენ Landmarks-ითა და `h1 → h2 → h3` სათაურებზე გადახტომით.', 'Screen-reader users navigate pages rapidly by jumping across landmarks and heading levels.'],
      ['`<button>` ღილაკია მოქმედებისთვის (გახსნა, წაშლა, შენახვა); `<a href="...">` ბმულია სხვა URL-ზე გადასასვლელად (მუშაობს ახალ ტაბში გახსნაც!).', 'Use `<button>` for actions and `<a href>` for URL navigation (preserving middle-click open-in-new-tab!).'],
      ['`:focus-visible` აჩენს მკაფიო კონტურს კლავიატურით (`Tab`) მოძრაობისას მაუსის კლიკის დაუმახინჯებლად.', '`:focus-visible` styles crisp keyboard focus rings without showing outlines on mouse clicks.'],
    ],
    [
      ['`outline: none` ჩანაცვლების გარეშე კლავიატურის მომხმარებელს სრულიად უსინათლოს ტოვებს, სად დგას ფოკუსი!', 'Global `outline: none` without `:focus-visible` replacement traps keyboard users completely!'],
      ['ხატულა-ღილაკი ტექსტისა და `aria-label`-ის გარეშე სქრინრიდერში ისმის უბრალოდ როგორც „Button“.', 'Icon-only buttons without `aria-label` announce simply as unlabeled "button".'],
    ],
    ['Accessibility Tree View (DevTools)', 'Tab-Only Keyboard Walkthrough'],
  ),
  'html:forms-media': node(
    bi('ნეიტივ `<form>` მართავს `FormData` სერიალიზაციას, Constraint Validation API-სა და `Enter` გაგზავნას; `<picture>`/`srcset` ირჩევს ეკრანის DPR-ის შესაბამის WebP/AVIF ფაილს; `<dialog>` კი იყენებს Top Layer-სა და ინერტულ ფონს.', 'Native `<form>` handles `FormData` and constraint validation; `<picture>`/`srcset` negotiates AVIF/WebP density; `<dialog>` manages Top-Layer modality.'),
    ['AVIF / WebP + srcset', 'Aspect-Ratio Zero CLS', 'Native `<dialog>` & FormData'],
    [
      ['ყველა `<img>`-ზე `width` და `height` მითითებით ბრაუზერი წინასწარ ინახავს ზუსტ პროპორციას (`aspect-ratio`) ფოტოს მოსვლამდე — CLS = 0!', 'Setting `width` and `height` on `<img>` reserves exact aspect-ratio space before bytes arrive — zero CLS!'],
      ['`autocomplete="email"`, `autocomplete="current-password"` და `inputmode="numeric"` მობილურზე შევსებას 3-ჯერ აჩქარებს.', 'Proper `autocomplete` and `inputmode` attributes open the exact mobile keypad and password autofill.'],
      ['`<details>` და `<summary>` ქმნის ნეიტივ გასაშლელ სექციას ნულოვანი JS კოდით (როგორც ამ პანელის ქვედა სექცია!).', '`<details>`/`<summary>` provides accessible collapsible accordions with zero JavaScript!'],
    ],
    [
      ['`placeholder` არ ცვლის `<label>`-ს: ჩაწერისთანავე ქრება და მომხმარებელს ავიწყდება რა ველი იყო.', 'Placeholders vanish as soon as typing starts and are never a substitute for `<label>`.'],
      ['4MB PNG ფოტოს ჩასმა 300px ბარათში `srcset`-ისა და WebP კონვერტაციის გარეშე.', 'Serving 4MB uncompressed PNGs inside tiny 300px cards wastes mobile data and LCP time.'],
    ],
    ['CLS Layout Shift Regions', 'Form Autofill & A11y Audit'],
  ),

  // ---- 11. LEVEL 2: CSS (4 nodes) ----
  'css:cascade': node(
    bi('კასკადის ალგორითმი წყვეტს კონფლიქტებს მკაცრი თანმიმდევრობით: Origin & `!important` → Inline Style → `@layer` რიგი → Specificity `(ID, Class, Tag)` → Source Order. თანამედროვე OKLCH ფერთა სივრცე ინარჩუნებს თანაბარ აღქმად სიკაშკაშეს ყველა ტონში.', 'Cascade resolution evaluates Origin/`!important` → `@layer` order → Specificity `(ID, Class, Type)` → Source Order, paired with perceptually uniform OKLCH color tokens.'),
    ['@layer reset, base, ui', 'Specificity (0,1,0)', 'OKLCH + Custom Properties'],
    [
      ['`@layer` საშუალებას გაძლევს მესამე მხარის სტილები დაბალ ფენაში ჩაკეტო ისე, რომ შენმა მარტივმა კლასმა `!important`-ის გარეშე გადაფაროს!', '`@layer` lets simple utility/component classes override high-specificity library selectors without `!important`!'],
      ['`:is()` და `:where()` ამოკლებს სელექტორებს — `:where()`-ს კი ნულოვანი `(0,0,0)` სპეციფიკურობა აქვს იოლი გადაფარვისთვის!', '`:where()` groups selectors with zero `(0,0,0)` specificity — ideal for clean reset/base defaults!'],
      ['ტექსტის კონტრასტი მინიმუმ `4.5:1` (დიდი სათაურისთვის `3:1`) უზრუნველყოფს წაკითხვადობას მზიან ეკრანსა და პროექტორზე.', 'Maintaining ≥4.5:1 contrast guarantees legibility on sunlit phones and classroom projectors alike.'],
    ],
    [
      ['Specificity Escalation (`#nav ul li a.active` → `!important` ყველგან) კოდბაზას გაუმართავს ხდის.', 'Deep ID selector chains spark `!important` escalation wars across stylesheets.'],
      ['ფერების მხოლოდ წითელი/მწვანე ტონით განსხვავება ხატულის გარეშე უხილავია დალტონიზმის მქონე 8% მამაკაცებისთვის.', 'Conveying error/success by red/green hue alone without icons fails color-blind users.'],
    ],
    ['DevTools Computed Cascade', 'OKLCH Color Picker (oklch.com)'],
  ),
  'css:layout': node(
    bi('Formatting Context ძრავა: ყველა ყუთი შედგება Content + Padding + Border + Margin შრეებისგან (`box-sizing: border-box`). Flexbox ანაწილებს თავისუფალ სივრცეს ერთ ღერძზე (`flex-grow/shrink/basis`), CSS Grid კი ხსნის 2D სვეტებისა და სტრიქონების სისტემას (`fr`, `minmax`, `subgrid`).', 'Layout engines solve `border-box` constraints across 1D Flexbox axes and 2D CSS Grid tracks (`fr`, `minmax()`, `subgrid`) plus Stacking Contexts.'),
    ['box-sizing: border-box', 'Grid `auto-fit, minmax()`', 'Flex `min-width: 0` Rule'],
    [
      ['`grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr))` აწყობს იდეალურ ადაპტიურ ბადეს ერთი Media Query-ს გარეშეც!', 'Intrinsic CSS Grid (`repeat(auto-fit, minmax(min(100%, 16rem), 1fr))`) creates responsive card grids with zero breakpoints!'],
      ['Flex ან Grid შვილში გრძელი ტექსტი რომ არ გაიჭრას გარეთ (`text-overflow: ellipsis`), კონტეინერს სჭირდება `min-width: 0`!', 'Add `min-width: 0` on Flex/Grid children so `text-overflow: ellipsis` truncates instead of overflowing!'],
      ['`gap` მუშაობს როგორც Grid-ში, ისე Flexbox-ში და აქრობს ბოლო ელემენტის ზედმეტი `margin-right`-ის პრობლემას.', '`gap` handles inter-item spacing cleanly in both Flex and Grid without `:last-child` margin hacks.'],
    ],
    [
      ['`z-index: 999999` არ მუშაობს, როცა მშობელი ქმნის საკუთარ ჩაკეტილ Stacking Context-ს (`transform`, `opacity < 1`, `isolation: isolate`).', '`z-index: 99999` fails when trapped inside a parent’s lower Stacking Context created by `transform` or `opacity`!'],
      ['ფიქსირებული `height: 400px` ბარათზე იწვევს ტექსტის გადაჭრას შრიფტის გადიდებისას ან ქართული გრძელი სიტყვებისას (`min-height` გამოიყენე!).', 'Hardcoding fixed `height` clips translated Georgian text or zoomed fonts — prefer `min-height`.'],
    ],
    ['DevTools Grid & Flex Overlays', 'Box Model Geometry Inspector'],
  ),
  'css:responsive': node(
    bi('Fluid Responsive სისტემა აერთიანებს Viewport ერთეულებს (`dvh`, `svh`, `vw`), მათემატიკურ ფუნქციებს (`clamp(min, fluid, max)`), `@media` ეკრანის პირობებს, `@container` კომპონენტის ზომის პირობებსა და User Preference მედია-მოთხოვნებს.', 'Modern responsive design blends intrinsic `clamp()` fluid math, `dvh` mobile-safe viewports, `@container` component queries, and OS preference media queries.'),
    ['`@container` Queries', '`clamp()` Fluid Scale', '`100dvh` Mobile Viewport'],
    [
      ['`@container` საშუალებას აძლევს ერთსა და იმავე ბარათს ფართო მთავარ სვეტში ჰორიზონტალური იყოს, ვიწრო გვერდითა პანელში კი — ვერტიკალური!', '`@container` lets the exact same card adapt automatically whether placed in a wide main grid or narrow sidebar!'],
      ['შეხების სამიზნე (Touch Target) მობილურზე უნდა იყოს მინიმუმ `44×44px`, ხოლო hover ეფექტები დაიცავი `@media (hover: hover)`-ით.', 'Keep mobile tap targets ≥44×44px and guard sticky hover styles inside `@media (hover: hover)`.'],
      ['`clamp(1rem, 0.85rem + 0.8vw, 1.5rem)` რბილად ზრდის შრიფტს ტელეფონიდან 4K მონიტორამდე ნახტომების გარეშე.', '`clamp()` scales typography smoothly from 360px phones up to 4K monitors without stepped jumps.'],
    ],
    [
      ['`100vw` დესკტოპზე მოიცავს ვერტიკალური სქროლბარის სიგანესაც და აჩენს არასასურველ ჰორიზონტალურ სქროლს (`100%` გამოიყენე!).', '`width: 100vw` includes vertical scrollbar width on Windows, causing horizontal overflow (`width: 100%` fixes it)!'],
      ['დესკტოპიდან დაწყება და მერე 15 `!important` გადაფარვით მობილურში ჩატენვა (Mobile-First ბევრად სუფთაა).', 'Retrofitting desktop-only fixed layouts onto mobile produces brittle override tangles.'],
    ],
    ['DevTools Device Mode (375px–4K)', 'Container Query Badge Inspector'],
  ),
  'css:composite': node(
    bi('GPU Compositor ხატავს ცალკე ტექსტურებად (Composited Layers) ატანილ ელემენტებს და ყოველ VSync-ზე მხოლოდ 4×4 ტრანსფორმაციის მატრიცასა და ალფას უცვლის შეიდერში — ნულოვანი CPU Layout, ნულოვანი CPU Paint!', 'The GPU Compositor caches promoted elements as VRAM textures and multiplies 4×4 transform matrices + alpha per VSync with zero CPU layout or paint.'),
    ['GPU Matrix4 `transform`', 'View Transitions API', '`prefers-reduced-motion`'],
    [
      ['60–120fps ოქროს წესი: ანიმაცია გაუკეთე მხოლოდ `transform` (`translate`, `scale`, `rotate`) და `opacity` თვისებებს!', 'Golden rule of 60–120fps UI: animate exclusively `transform` and `opacity`!'],
      ['FLIP ტექნიკა და ახალი View Transitions API რთულ განლაგების ცვლილებასაც კი GPU `transform` ანიმაციად აქცევს.', 'FLIP and the native View Transitions API turn layout state changes into smooth GPU-composited morphs.'],
      ['`@media (prefers-reduced-motion: reduce)` ამშვიდებს ძლიერ მოძრაობას ვესტიბულური მგრძნობელობის მქონე ადამიანებისთვის.', 'Honor `prefers-reduced-motion: reduce` for users sensitive to parallax and zoom motion.'],
    ],
    [
      ['`transition: all 0.3s` უნებლიედ აანიმირებს `width`/`padding`/`top`-ს და იწვევს Reflow ჭედვას — ჩამოთვალე კონკრეტული თვისება (`transition: transform .25s, opacity .25s`)!', '`transition: all` accidentally animates layout properties on resize — specify exact properties!'],
      ['უზარმაზარი `blur(60px)` ანიმაციის დროს ყოველ კადრზე თავიდან ითვლის კონვოლუციას GPU-ზე.', 'Animating large `filter: blur()` radii forces expensive multi-pass GPU convolutions every frame.'],
    ],
    ['Rendering → Layer Borders & Paint Flash', 'Performance Compositor Track'],
  ),

  // ---- 12. LEVEL 2: JAVASCRIPT (5 nodes) ----
  'js:stack': node(
    bi('LIFO (Last-In, First-Out) სტრუქტურა: ყოველი ფუნქციის გამოძახება დებს Execution Frame-ს (პარამეტრები, ლოკალური პრიმიტივები, დაბრუნების მისამართი). V8 სტეკის ლიმიტი ~10,000 ჩადგმული ფრეიმია. სანამ სტეკში თუნდაც 1 ფუნქციაა, ბრაუზერი ვერც კლიკს დაამუშავებს და ვერც კადრს დახატავს!', 'LIFO call frames store local primitives and return pointers; while ANY frame executes on the Stack, browser input and painting are completely paused!'),
    ['LIFO Execution Frames', '~10k Recursion Limit', 'Long Task > 50ms'],
    [
      ['50 მწმ-ზე გრძელი ნებისმიერი სინქრონული ფუნქცია ითვლება Long Task-ად და აფუჭებს INP რეაქციას.', 'Any synchronous stack execution exceeding 50ms registers as a Long Task hurting INP.'],
      ['სუფთა (Pure) პატარა ფუნქციებს V8 TurboFan ავტომატურად აერთიანებს (Inlining) ნულოვანი გამოძახების ხარჯით.', 'V8 TurboFan automatically inlines hot, monomorphic functions for near-native speed.'],
      ['Error Stack Trace ზუსტად ამ Call Stack-ის სნაპშოტია ზემოდან ქვემოთ შეცდომის მომენტში!', 'An Error stack trace is literally a top-to-bottom snapshot of active Call Stack frames!'],
    ],
    [
      ['`RangeError: Maximum call stack size exceeded` უსასრულო რეკურსიის ან ღრმა ხის რეკურსიული შემოვლის გამო (გადააკეთე იტერაციულ `while` სტეკად).', 'Deep tree recursion blowing the call stack — convert deep traversals to an explicit iterative array stack.'],
      ['მძიმე Regex (Catastrophic Backtracking) ერთ სტრიქონზე 5 წამით ყინავს Call Stack-ს.', 'Evil backtracking Regular Expressions lock the single JS thread for seconds on crafted strings.'],
    ],
    ['Sources → Call Stack & Scope', 'Flamechart Long-Task Triangles'],
  ),
  'js:heap': node(
    bi('V8 Heap იყოფა New Space-ად (პატარა, ხანმოკლე ობიექტები, რომლებსაც Scavenger GC 1–2 მწმ-ში წმენდს) და Old Space-ად (დიდხანს ცოცხალი ობიექტები — Concurrent Mark-Sweep-Compact). Garbage Collector ტოვებს ყველაფერს, რაზეც Root-იდან (`window`, Stack, Closures) ბმული მიდის.', 'V8’s generational Heap splits short-lived Young objects (fast Scavenger GC) from Old-generation objects (concurrent Mark-Sweep), freeing unreachable graphs.'),
    ['Young + Old Gen GC', 'Reference vs Value', 'WeakMap / WeakRef'],
    [
      ['ობიექტები და მასივები გადაეცემა მისამართით (Reference): `const b = a; b.x = 1` ცვლის `a`-საც! უსაფრთხო კოპირებისთვის გამოიყენე `{ ...a }` ან `structuredClone()`.', 'Objects pass by reference (`b = a` shares the exact same Heap allocation) — use spread or `structuredClone()` for immutable updates!'],
      ['ერთნაირი ფორმის ობიექტების შექმნა (ველების იგივე თანმიმდევრობით) V8-ს აძლევს სწრაფი Hidden Class-ის გამოყენების საშუალებას.', 'Initializing object properties in consistent order keeps V8 Hidden Classes monomorphic and fast.'],
      ['`WeakMap` ინახავს DOM კვანძზე მიბმულ მეტა-მონაცემს ისე, რომ კვანძის წაშლისას მეხსიერების გაჟონვას არ იწვევს.', '`WeakMap` attaches metadata to objects without preventing Garbage Collection when removed.'],
    ],
    [
      ['Allocation Churn 60fps ციკლში: `requestAnimationFrame`-ში ყოველ კადრზე ათასობით `new Vector3()`-ის შექმნა იწვევს GC პაუზებს (გადაიყენე ერთი `tmp` ობიექტი, როგორც `stage.js`-შია!).', 'Allocating thousands of temporary objects inside 60fps render loops causes GC micro-stutters — reuse scratch vectors!'],
      ['უზარმაზარი გლობალური მასივი ან Closure, რომელიც აღარ გჭირდება, მაგრამ Root-იდან მიღწევადია — GC მას ვერასოდეს წაშლის.', 'GC frees only unreachable memory — forgotten entries in a global `Map` live forever!'],
    ],
    ['Heap Snapshot Comparison', 'Allocation Sampling Profiler'],
  ),
  'js:loop': node(
    bi('Event Loop-ის ზუსტი 1 ბრუნის წესი: 1) შეასრულე მიმდინარე სინქრონული კოდი / 1 Macrotask (`setTimeout`, Click, Message); 2) დაცალე **ყველა** Microtask (`Promise.then/await`, `queueMicrotask`) სანამ რიგი 0 არ გახდება; 3) თუ ეკრანის VSync დროა — გაუშვი `rAF` + Style + Layout + Paint.', 'Exact Event Loop tick: 1) Run 1 Macrotask to completion, 2) Drain ALL Microtasks (including newly queued ones!), 3) If VSync due, run `requestAnimationFrame` + Layout/Paint.'),
    ['1 Macrotask → All Microtasks → Paint', 'Promise VIP Queue', 'Non-Blocking Async I/O'],
    [
      ['`async / await` არის სუფთა სინტაქსური გარსი Promise Microtask-ებზე — `await`-ის შემდგომი კოდი სწორედ Microtask რიგში ჯდება!', 'Code after `await` resumes inside the high-priority Microtask queue once the awaited Promise settles!'],
      ['`setTimeout(fn, 0)` არ ნიშნავს 0 მწმ-ს — ნიშნავს „ჩადე Macrotask რიგში მიმდინარე სტეკის, ყველა Microtask-ისა და შესაძლო ხატვის შემდეგ“ (მინ. ~4ms).', '`setTimeout(fn, 0)` defers work to a future Macrotask turn after microtasks and pending paints!'],
      ['არასოდეს დატოვო Unhandled Promise Rejection — ყველა ასინქრონულ ჯაჭვს სჭირდება `try/catch` ან `.catch()`.', 'Every async boundary needs explicit `try/catch` error handling to prevent silent unhandled rejections.'],
    ],
    [
      ['`arr.forEach(async x => await save(x))` **არ ელოდება** `await`-ს! გამოიყენე `for (const x of arr) await save(x)` ან პარალელური `await Promise.all(arr.map(save))`!', '`Array.forEach(async ...)` fires promises blindly without awaiting — use `for...of` or `Promise.all(arr.map(...))`!'],
      ['Promise Constructor Anti-Pattern: უკვე არსებული `fetch()`-ის ტყუილად შეფუთვა `new Promise(...)`-ში.', 'Wrapping `fetch()` inside `new Promise()` swallows errors unnecessarily.'],
    ],
    ['Loupe / Async Call Stacks', 'Performance Task Breakdown'],
  ),
  'js:webapis': node(
    bi('`fetch`, `setTimeout`, `IntersectionObserver`, `ResizeObserver`, `Canvas/WebGL`, `AudioContext` და `crypto.subtle` არ არის თვითონ JS ძრავის ნაწილი — ეს ბრაუზერის C++/Rust ნაკადებია, რომლებიც ფონურად ასრულებენ საქმეს და მზა პასუხს აბრუნებენ Event Loop-ში!', '`fetch`, timers, `IntersectionObserver`, `Canvas/WebGL`, and `crypto.subtle` are native browser C++/Rust subsystems working off-thread and posting completions back to the Event Loop.'),
    ['`fetch` + ReadableStream', 'Intersection / ResizeObserver', 'WebGL2 / WebGPU / Audio'],
    [
      ['სქროლზე `window.onscroll` გამოთვლების ნაცვლად გამოიყენე ნეიტივ `IntersectionObserver` — ბრაუზერი თვითონ გეტყვის, როდის გამოჩნდა ელემენტი ეკრანზე!', 'Replace manual scroll-position math with `IntersectionObserver` for zero-jank lazy loading and visibility triggers!'],
      ['`crypto.randomUUID()` და `Intl.DateTimeFormat("ka-GE")` ჩაშენებულია ყველა თანამედროვე ბრაუზერში გარე ბიბლიოთეკების გარეშე!', 'Built-in `crypto.randomUUID()` and `Intl` locale formatters replace hundreds of kilobytes of npm libraries!'],
      ['`fetch()` არ აგდებს Exception-ს `404` ან `500` სტატუსზე (მხოლოდ ქსელის გათიშვაზე) — ყოველთვის შეამოწმე `if (!res.ok)`!', '`fetch()` rejects only on network failure, NOT on HTTP 404/500 — always check `if (!res.ok)`!'],
    ],
    [
      ['XSS ხვრელი: მომხმარებლის ტექსტის ჩასმა `el.innerHTML = input`-ით რთავს `<img onerror="evil()">` სკრიპტს (`el.textContent = input` 100%-ით უსაფრთხოა!).', 'Assigning untrusted strings to `innerHTML` executes injected XSS scripts — always use `textContent`!'],
      ['`fetch` Timeout-ის გარეშე: გამოიყენე `AbortSignal.timeout(8000)`, რომ გაჭედილმა კავშირმა სპინერი სამუდამოდ არ დატოვოს.', 'Use `AbortSignal.timeout(8000)` so hung network sockets fail cleanly instead of spinning forever.'],
    ],
    ['MDN Web APIs Reference', 'DevTools Event Listeners Tab'],
  ),
  'js:workers': node(
    bi('Dedicated Web Worker ქმნის სრულიად ცალკე OS ნაკადსა და იზოლირებულ V8 ინსტანციას პროცესორის სხვა ბირთვზე. კომუნიკაცია ხდება `postMessage` Structured Clone-ით ან ნულოვანი კოპირების `Transferable` (`ArrayBuffer`) გადაცემით.', 'Web Workers spawn a separate OS thread with an isolated V8 heap on another CPU core, exchanging data via `postMessage` or zero-copy Transferable `ArrayBuffer` ownership.'),
    ['True Multi-Core Parallelism', 'Zero-Copy Transferables', 'Isolated V8 Heap'],
    [
      ['CSV/Excel პარსინგი, 50,000 ჩანაწერის ძებნა/ფილტრაცია, PDF/სურათის კომპრესია და კრიპტოგრაფია Worker-ში ტოვებს UI-ს 60fps-ზე.', 'Offloading CSV parsing, fuzzy search, image compression, or syntax highlighting to a Worker keeps UI locked at 60fps.'],
      ['`Transferable` ბუფერის გადაცემისას (`worker.postMessage(buf, [buf])`) 50MB მონაცემი გადადის 0.01 მწმ-ში კოპირების გარეშე!', 'Transferring an `ArrayBuffer` moves 50MB across threads in microseconds with zero memory copying!'],
      ['Comlink ბიბლიოთეკა Worker-თან საუბარს ჩვეულებრივ `await worker.compute()` გამოძახებად აქცევს.', 'RPC wrappers like Comlink turn `postMessage` plumbing into clean `async/await` calls.'],
    ],
    [
      ['Serialization Bottleneck: ყოველ კადრზე უზარმაზარი JSON ობიექტის კლონირება `postMessage`-ით თვითონ ჭედავს Main Thread-ს — გამოიყენე TypedArray Transferables!', 'Cloning huge nested JS objects via `postMessage` every frame stalls the main thread on serialization!'],
      ['50 Worker-ის გახსნა 8-ბირთვიან კომპიუტერზე ხარჯავს RAM-ს — შემოიფარგლე `navigator.hardwareConcurrency` აუზით.', 'Spawning more workers than `navigator.hardwareConcurrency` wastes RAM and context-switching overhead.'],
    ],
    ['DevTools Sources → Threads Panel', 'navigator.hardwareConcurrency'],
  ),

  // ---- 13. LEVEL 2: WEBAPP (4 nodes) ----
  'webapp:ts-vite': node(
    bi('Vite დეველოპმენტში იყენებს ბრაუზერის ნეიტივ ES Modules-ს + esbuild-ს მყისიერი HMR-ისთვის (<30ms), Production-ში კი კრავს ოპტიმიზებულ Tree-Shaken ჩანქებს. TypeScript-ის სტრუქტურული ტიპების ძრავა კომპილაციისას ამოწმებს ყველა შესაძლო განშტოებას (Control-Flow Narrowing).', 'Vite serves native ESM with sub-30ms HMR in dev and tree-shaken chunks in prod, while TypeScript’s control-flow analyzer verifies structural type contracts before runtime.'),
    ['strict: true + Discriminated Unions', 'Vite ESM HMR <30ms', 'Zod Runtime Validation'],
    [
      ['Discriminated Unions (`type State = { status: "loading" } | { status: "ok"; data: User }`) შეუძლებელს ხდის `data`-ზე წვდომას შემოწმების გარეშე!', 'Discriminated Unions make impossible UI states unrepresentable at compile time!'],
      ['`strict: true` და `noUncheckedIndexedAccess` წინასწარ იჭერს `Cannot read properties of undefined` ბაგების 90%-ს.', '`strict: true` + `noUncheckedIndexedAccess` eliminate the vast majority of `undefined` production crashes.'],
      ['`unknown` სჯობს `any`-ს: ის გაიძულებს ჯერ შეამოწმო ტიპი გამოყენებამდე.', 'Prefer `unknown` over `any` for untrusted inputs so narrowing is enforced before property access.'],
    ],
    [
      ['Type Assertion Lie (`const user = (await res.json()) as User`): სერვერი თუ შეცვლის ველს, TS ჩუმადაა და აპი იმსხვრევა რენდერისას (გამოიყენე `UserSchema.parse()`!).', '`as User` lies to the compiler — validate external API payloads at runtime with Zod!'],
      ['Barrel Files (`index.ts` რომელიც 200 კომპონენტს აექსპორტებს) ანელებს HMR-სა და ართულებს Tree-Shaking-ს.', 'Giant barrel `index.ts` files force bundlers to parse hundreds of unused modules.'],
    ],
    ['tsc --noEmit', 'npx vite-bundle-visualizer'],
  ),
  'webapp:components': node(
    bi('React Fiber წარმოადგენს კომპონენტების ხეს მეხსიერებაში ორმაგი ბუფერით (`current` vs `workInProgress`). State ცვლილებისას Render ფაზა სუფთად ითვლის ახალ ვირტუალურ ხეს (შეიძლება დაპაუზდეს `useTransition`-ით), Commit ფაზა კი მინიმალურ DOM ცვლილებას ასრულებს ერთ სინქრონულ ნაბიჯში.', 'React Fiber maintains double-buffered component trees (`current` vs `workInProgress`), computing pure diffs during interruptible Render lanes and applying minimal DOM mutations in Commit.'),
    ['Pure Render + Sync Commit', 'Stable `key` Identity', 'Composition > Prop Drilling'],
    [
      ['State დაწიე რაც შეიძლება ახლოს იმ კომპონენტთან, რომელიც მას იყენებს (State Colocation) — ასე მშობელი ხე ტყუილად არ გადაიხატება!', 'Colocate fast-changing state (like text input) down inside leaf components so parent trees never re-render!'],
      ['Derived State (მაგ. `filteredItems` ან `totalPrice`) დაითვალე პირდაპირ რენდერისას და **არა** `useEffect + setState`-ით!', 'Compute derived values inline during render instead of syncing duplicate state inside `useEffect`!'],
      ['სიებში `key={item.id}` აუცილებელია, რომ წაშლის ან დახარისხებისას React-მა სწორი DOM ელემენტი შეინარჩუნოს.', 'Stable database IDs (`key={item.id}`) preserve input focus and animations across list reorders.'],
    ],
    [
      ['Infinite `useEffect` Loop: ეფექტის შიგნით იმ ობიექტის განახლება, რომელიც Dependency მასივში დევს ახალი რეფერენსით.', 'Creating a fresh object/array in render and passing it to a `useEffect` dependency triggers infinite render loops.'],
      ['`key={index}` დინამიკურ სიაში ურევს ჩაწერილ ტექსტსა და მონიშნულ Checkbox-ებს პირველი ელემენტის წაშლისას.', 'Using array `index` as `key` attaches old input state to the wrong item when rows insert or delete.'],
    ],
    ['React DevTools Highlight Updates', 'React Profiler Flamegraph'],
  ),
  'webapp:router-query': node(
    bi('Client Router მართავს History API-სა და URL სეგმენტების Code-Splitting ჩატვირთვას, ხოლო TanStack Query მუშაობს სერვერული მონაცემების სინქრონიზატორად: აერთიანებს ერთნაირ მოთხოვნებს, ინახავს `queryKey` ქეშს, ანახლებს ფონურად ფოკუსისას და აუქმებს გაუქმებულ მოთხოვნებს.', 'Client routers orchestrate History API transitions and route-split chunks while TanStack Query deduplicates requests, caches by `queryKey`, and revalidates stale data in the background.'),
    ['Stale-While-Revalidate Cache', 'Request Deduplication', 'Optimistic Rollback'],
    [
      ['თუ 5 კომპონენტი ერთდროულად ითხოვს `useQuery(["user"])`-ს, ქსელში იგზავნება მხოლოდ **1** HTTP მოთხოვნა!', 'Five components calling `useQuery(["user"])` simultaneously trigger just ONE shared HTTP request!'],
      ['მუტაციის შემდეგ `invalidateQueries(["todos"])` ავტომატურად ანახლებს ეკრანს ხელით სტეიტის ძებნის გარეშე.', 'Declarative query invalidation keeps UI lists fresh after mutations with zero manual array splicing.'],
      ['Route Prefetching (მაუსის მიტანისას შემდეგი გვერდის კოდისა და მონაცემის წინასწარ მოტანა) ნავიგაციას 0 მწმ-იანს ხდის.', 'Prefetching route chunks and queries on link hover makes page transitions feel instantaneous.'],
    ],
    [
      ['Manual `useEffect` Fetching: ხშირად აკლია Loading/Error სტეიტი, ქეში, Retry და `AbortController` — ქმნის Race Condition ბაგებს.', 'Hand-rolled `useEffect` fetches omit deduplication, caching, retries, and cancellation cleanup.'],
      ['დავიწყებული პარამეტრი `queryKey`-ში (`["posts"]` ნაცვლად `["posts", page, filter]`-ისა) აჩვენებს სხვა ფილტრის ძველ ქეშს!', 'Omitting filter variables from `queryKey` serves stale cached results from previous searches!'],
    ],
    ['TanStack Query DevTools', 'URL SearchParams State'],
  ),
  'webapp:ssr-fullstack': node(
    bi('Next.js App Router კომპონენტებს ნაგულისხმევად სერვერზე უშვებს (RSC): სერვერი პირდაპირ კითხულობს ბაზას (0ms შიდა ქსელით), აგზავნის მზა HTML-სა და სტრიმინგ `<Suspense>` ნაწილებს, ხოლო ბრაუზერში იგზავნება JS მხოლოდ ინტერაქტიული `"use client"` კუნძულებისთვის.', 'React Server Components execute close to the database, streaming HTML + `<Suspense>` chunks while shipping client JS bundles strictly for interactive `"use client"` islands.'),
    ['SSR + Streaming Suspense', 'Zero-Bundle Server Components', 'Server Actions + DB RLS'],
    [
      ['საიდუმლო API გასაღებები და პირდაპირი DB მოთხოვნები Server Component-ში არასოდეს ტოვებს სერვერს — ბრაუზერში 0 ბაიტი ხვდება.', 'Database queries and secret keys inside Server Components never ship a single byte to the browser.'],
      ['`<Suspense fallback={<Skeleton />}>` მყისიერად აჩენს გვერდის ჩარჩოს, სანამ ნელი ანალიტიკური ბლოკი იტვირთება.', '`<Suspense>` boundaries stream the instant page shell without blocking on one slow dashboard widget.'],
      ['Supabase Auth + PostgreSQL RLS გაძლევს სრულფასოვან უსაფრთხო Full-Stack ბექენდს მინიმალური ინფრასტრუქტურით.', 'Pairing SSR auth cookies with Postgres RLS secures data access end-to-end.'],
    ],
    [
      ['Server Action Auth Check-ის დავიწყება: `"use server"` ფუნქცია საჯარო HTTP POST ენდპოინტია — ყოველთვის შეამოწმე მომხმარებლის სესია შიგნით!', '`"use server"` functions compile to public HTTP POST endpoints — verify session authorization inside every single one!'],
      ['Sequential `await` Waterfall Server Component-ში: 3 დამოუკიდებელი ბაზის მოთხოვნა გაუშვი `Promise.all`-ით!', 'Sequential `await` calls inside Server Components add up DB latencies — parallelize with `Promise.all`!'],
    ],
    ['Next.js Route Bundle Sizes', 'Supabase RLS Policy Tester'],
  ),
};

export function getProGuide(worldId) {
  return PRO_WORLD_GUIDE[worldId] ?? PRO_WORLD_GUIDE.macro;
}

export function getProNodeGuide(worldId, nodeId) {
  if (!nodeId) return null;
  return PRO_NODE_GUIDE[`${worldId}:${nodeId}`] ?? null;
}
