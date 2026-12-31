'use strict';
// Plain-language descriptions in Georgian and English. key = exe name without ".exe", lower case.
// kind picks the figure, the colour and the category name (see src/renderer/palette.js and i18n.js).
const APPS = {};
const both = v => (Array.isArray(v) ? { ka: v[0], en: v[1] } : { ka: v, en: v });
const add = (names, title, kind, ka, en) => { for (const n of Array.isArray(names) ? names : names.split(' ')) APPS[n] = { title: both(title), kind, what: { ka, en } }; };

add('chrome', 'Chrome', 'browser', 'ინტერნეტ-ბრაუზერი. აქედან ხსნი საიტებს, ვიდეოს და ფოსტას.', 'Web browser: sites, video and mail open here.');
add('msedge', 'Edge', 'browser', 'Microsoft-ის ინტერნეტ-ბრაუზერი.', "Microsoft's web browser.");
add('firefox', 'Firefox', 'browser', 'ინტერნეტ-ბრაუზერი.', 'Web browser.');
add('opera opera_gx', 'Opera', 'browser', 'ინტერნეტ-ბრაუზერი.', 'Web browser.');
add('brave', 'Brave', 'browser', 'ინტერნეტ-ბრაუზერი, რომელიც რეკლამას ბლოკავს.', 'Web browser that blocks ads.');
add('vivaldi', 'Vivaldi', 'browser', 'ინტერნეტ-ბრაუზერი.', 'Web browser.');

add('discord', 'Discord', 'chat', 'ხმოვანი და ტექსტური საუბარი მეგობრებთან.', 'Voice and text chat with friends.');
add('zoom', 'Zoom', 'chat', 'ვიდეოზარები და შეხვედრები.', 'Video calls and meetings.');
add('telegram', 'Telegram', 'chat', 'მესენჯერი.', 'Messenger.');
add('whatsapp whatsapp.root', 'WhatsApp', 'chat', 'მესენჯერი.', 'Messenger.');
add('viber', 'Viber', 'chat', 'მესენჯერი და ზარები.', 'Messages and calls.');
add('skype', 'Skype', 'chat', 'ზარები და მიმოწერა.', 'Calls and messages.');
add('teams ms-teams', 'Teams', 'chat', 'სამუშაო მიმოწერა და შეხვედრები.', 'Work chat and meetings.');
add('slack', 'Slack', 'chat', 'სამუშაო მიმოწერა.', 'Work chat.');
add('messenger', 'Messenger', 'chat', 'მესენჯერი.', 'Messenger.');

add('steam', 'Steam', 'game', 'თამაშების მაღაზია და გამშვები.', 'Game store and launcher.');
add('epicgameslauncher', 'Epic Games', 'game', 'თამაშების მაღაზია და გამშვები.', 'Game store and launcher.');
add('eadesktop origin', 'EA App', 'game', 'EA-ის თამაშების გამშვები.', "Launcher for EA's games.");
add('ubisoftconnect upc', 'Ubisoft Connect', 'game', 'Ubisoft-ის თამაშების გამშვები.', "Launcher for Ubisoft's games.");
add('battle.net', 'Battle.net', 'game', 'Blizzard-ის თამაშების გამშვები.', "Launcher for Blizzard's games.");
add('memu', 'MEmu', 'game', 'Android-ის ემულატორი: ტელეფონის აპებს კომპიუტერზე უშვებს.', 'Android emulator: runs phone apps on the computer.');
add('generals generalszh generalsonlinezh', 'C&C Generals', 'game', 'სტრატეგიული თამაში.', 'Strategy game.');
add('needforspeedheat', 'NFS Heat', 'game', 'რბოლის თამაში.', 'Racing game.');
add('gamebar', 'Xbox', 'game', 'Windows-ის სათამაშო პანელი.', "Windows' game bar.");

add('code', 'VS Code', 'dev', 'კოდის რედაქტორი.', 'Code editor.');
add(['antigravity', 'antigravity ide'], 'Antigravity', 'dev', 'კოდის რედაქტორი ხელოვნური ინტელექტით.', 'Code editor with AI.');
add('cursor', 'Cursor', 'dev', 'კოდის რედაქტორი ხელოვნური ინტელექტით.', 'Code editor with AI.');
add('devenv', 'Visual Studio', 'dev', 'პროგრამების შესაქმნელი გარემო.', 'A workshop for building programs.');
add('claude', 'Claude', 'ai', 'ხელოვნური ინტელექტის ასისტენტი.', 'AI assistant.');
add('chatgpt', 'ChatGPT', 'ai', 'ხელოვნური ინტელექტის ასისტენტი.', 'AI assistant.');
add('ollama', 'Ollama', 'ai', 'ხელოვნური ინტელექტი, რომელიც შენს კომპიუტერზე მუშაობს.', 'AI that runs on this computer.');
add('node', 'Node.js', 'dev', 'უშვებს JavaScript-ზე დაწერილ პროგრამებს.', 'Runs programs written in JavaScript.');
add('python', 'Python', 'dev', 'უშვებს Python-ზე დაწერილ პროგრამებს.', 'Runs programs written in Python.');
add('git', 'Git', 'dev', 'კოდის ცვლილებების ისტორია.', 'Keeps the history of code changes.');
add('mongod', 'MongoDB', 'dev', 'მონაცემთა ბაზა. ფონურად ელოდება მოთხოვნებს.', 'Database. Waits for requests in the background.');
add('mongodbcompass', 'MongoDB Compass', 'dev', 'მონაცემთა ბაზის სანახავი პროგრამა.', 'Viewer for a database.');
add('postgres', 'PostgreSQL', 'dev', 'მონაცემთა ბაზა. ფონურად ელოდება მოთხოვნებს.', 'Database. Waits for requests in the background.');
add('mysqld', 'MySQL', 'dev', 'მონაცემთა ბაზა. ფონურად ელოდება მოთხოვნებს.', 'Database. Waits for requests in the background.');
add('postman', 'Postman', 'dev', 'ვებ-სერვისების სატესტო პროგრამა.', 'Tests web services.');
add(['docker desktop'], 'Docker', 'dev', 'პროგრამებს იზოლირებულ „ყუთებში" უშვებს.', 'Runs programs in isolated boxes.');
add('vmmem', ['ვირტუალური მანქანა', 'Virtual machine'], 'dev', 'კომპიუტერი კომპიუტერში: Linux ან ემულატორი.', 'A computer inside the computer: Linux or an emulator.');
add('powershell', ['ტერმინალი', 'Terminal'], 'dev', 'ბრძანებების ფანჯარა.', 'A window for typed commands.');

add('spotify', 'Spotify', 'media', 'მუსიკა ინტერნეტიდან.', 'Music from the internet.');
add('vlc', 'VLC', 'media', 'ვიდეოს და მუსიკის დამკვრელი.', 'Plays video and music.');
add('obs64', 'OBS', 'media', 'ეკრანის ჩამწერი და სტრიმინგი.', 'Screen recording and streaming.');
add('screenrec', 'ScreenRec', 'media', 'ეკრანის ჩამწერი.', 'Screen recorder.');
add('photoshop', 'Photoshop', 'media', 'ფოტოების რედაქტორი.', 'Photo editor.');
add('audiodg', ['Windows-ის ხმა', 'Windows Audio'], 'media', 'ხმას ამზადებს დინამიკისთვის ან ყურსასმენისთვის.', 'Prepares sound for the speakers or headphones.');

add('msmpeng', 'Defender', 'security', 'Windows-ის ანტივირუსი. ფაილებს ამოწმებს, რომ საფრთხე არ შემოვიდეს.', "Windows' antivirus. It checks files so nothing harmful gets in.");
add('explorer', 'Explorer', 'system', 'სამუშაო მაგიდა, ამოცანების ზოლი და საქაღალდეების ფანჯრები.', 'The desktop, the taskbar and folder windows.');
add('searchindexer', ['ძებნის ინდექსი', 'Search index'], 'system', 'Windows ფაილების სიას ადგენს, რომ ძებნამ სწრაფად იმუშაოს.', 'Windows lists your files so that search is fast.');
add('dwm', ['ეკრანის მხატვარი', 'Desktop painter'], 'system', 'ხატავს ფანჯრებს, ჩრდილებს და ანიმაციებს ეკრანზე.', 'Draws windows, shadows and animations on the screen.');
add('trustedinstaller', 'Windows Update', 'system', 'განახლებებს ეძებს, იწერს და აყენებს.', 'Finds, downloads and installs updates.');
add('system', ['Windows-ის ბირთვი', 'Windows core'], 'system', 'სისტემის გული: აკავშირებს პროგრამებს და მოწყობილობებს.', 'The heart of the system: connects programs with devices.');

add('onedrive', 'OneDrive', 'cloud', 'ფაილებს ღრუბელში ინახავს.', 'Keeps files in the cloud.');
add('googledrivefs', 'Google Drive', 'cloud', 'ფაილებს ღრუბელში ინახავს.', 'Keeps files in the cloud.');
add('dropbox', 'Dropbox', 'cloud', 'ფაილებს ღრუბელში ინახავს.', 'Keeps files in the cloud.');
add('winword', 'Word', 'office', 'ტექსტური დოკუმენტები.', 'Text documents.');
add('excel', 'Excel', 'office', 'ცხრილები.', 'Spreadsheets.');
add('powerpnt', 'PowerPoint', 'office', 'პრეზენტაციები.', 'Presentations.');
add('outlook olk', 'Outlook', 'office', 'ელფოსტა და კალენდარი.', 'Mail and calendar.');
add('notepad', 'Notepad', 'office', 'მარტივი ტექსტური რედაქტორი.', 'Simple text editor.');
add('acrobat acrord32', 'Acrobat', 'office', 'PDF დოკუმენტები.', 'PDF documents.');

add('nvcontainer', 'NVIDIA', 'driver', 'ვიდეობარათის დამხმარე პროგრამა.', 'Helper for the graphics card.');
add('rvrvpngui', 'Radmin VPN', 'tool', 'კომპიუტერებს ერთ ვირტუალურ ქსელში აერთიანებს.', 'Joins computers into one virtual network.');
add('qbittorrent utorrent bittorrent', 'Torrent', 'tool', 'ფაილების ჩამოტვირთვა სხვა მომხმარებლებისგან.', 'Downloads files from other people.');
add('winrar 7zfm 7zg', ['არქივატორი', 'Archiver'], 'tool', 'ფაილებს კუმშავს და შლის არქივს.', 'Packs and unpacks files.');
add('curl', 'curl', 'tool', 'ფაილების გადმომწერი ხელსაწყო.', 'Downloads files.');

// ---- Mac. Programs are known there by their bundle ID, in lower case; those that exist on Windows as well use its description.
const MAC_ID = {
  'com.google.chrome': 'chrome', 'com.microsoft.edgemac': 'msedge', 'org.mozilla.firefox': 'firefox', 'com.operasoftware.opera': 'opera', 'com.brave.browser': 'brave', 'com.vivaldi.vivaldi': 'vivaldi',
  'com.hnc.discord': 'discord', 'us.zoom.xos': 'zoom', 'ru.keepcoder.telegram': 'telegram', 'net.whatsapp.whatsapp': 'whatsapp', 'com.viber.osx': 'viber', 'com.microsoft.teams2': 'teams', 'com.tinyspeck.slackmacgap': 'slack',
  'com.valvesoftware.steam': 'steam', 'com.microsoft.vscode': 'code', 'com.todesktop.230313mzl4w4u92': 'cursor', 'com.anthropic.claudefordesktop': 'claude', 'com.openai.chat': 'chatgpt', 'com.openai.codex': 'chatgpt',
  'com.electron.ollama': 'ollama', 'org.python.python': 'python', 'com.postmanlabs.mac': 'postman', 'com.docker.docker': 'docker desktop', 'com.spotify.client': 'spotify', 'org.videolan.vlc': 'vlc', 'com.obsproject.obs-studio': 'obs64',
  'com.microsoft.onedrive': 'onedrive', 'com.google.drivefs': 'googledrivefs', 'com.getdropbox.dropbox': 'dropbox', 'com.microsoft.word': 'winword', 'com.microsoft.excel': 'excel', 'com.microsoft.powerpoint': 'powerpnt', 'com.microsoft.outlook': 'outlook',
};
const MAC_APPS = {};
const mac = (id, title, kind, ka, en) => { MAC_APPS[id] = { title: both(title), kind, what: { ka, en } }; };
mac('com.apple.safari', 'Safari', 'browser', 'Apple-ის ინტერნეტ-ბრაუზერი. აქედან ხსნი საიტებს და ვიდეოს.', "Apple's web browser: sites and video open here.");
mac('com.apple.finder', 'Finder', 'tool', 'ფაილები, საქაღალდეები და სამუშაო მაგიდა.', 'Files, folders and the desktop.');
mac('com.apple.mail', 'Mail', 'office', 'ელფოსტა.', 'Mail.');
mac('com.apple.mobilesms', 'Messages', 'chat', 'მესენჯერი: iMessage და SMS.', 'Messenger: iMessage and SMS.');
mac('com.apple.facetime', 'FaceTime', 'chat', 'ვიდეო და ხმოვანი ზარები.', 'Video and voice calls.');
mac('com.apple.ical', ['კალენდარი', 'Calendar'], 'office', 'შეხვედრები და შეხსენებები.', 'Meetings and reminders.');
mac('com.apple.notes', ['ჩანაწერები', 'Notes'], 'office', 'ჩანაწერების წიგნაკი.', 'A notebook.');
mac('com.apple.reminders', ['შეხსენებები', 'Reminders'], 'office', 'გასაკეთებელი საქმეების სია.', 'A list of things to do.');
mac('com.apple.photos', ['ფოტოები', 'Photos'], 'media', 'ფოტოების და ვიდეოების კოლექცია.', 'Your photos and videos.');
mac('com.apple.music', 'Music', 'media', 'მუსიკის დამკვრელი.', 'Plays music.');
mac('com.apple.tv', 'Apple TV', 'media', 'ფილმები და სერიალები.', 'Films and series.');
mac('com.apple.ibooksx', ['წიგნები', 'Books'], 'media', 'წიგნების წასაკითხი პროგრამა.', 'Reads books.');
mac('com.apple.weather', ['ამინდი', 'Weather'], 'tool', 'ამინდის პროგნოზი. ხანდახან მხოლოდ მისი ვიჯეტი მუშაობს.', 'The forecast. Sometimes only its widget is running.');
mac('com.apple.stocks', ['აქციები', 'Stocks'], 'tool', 'ბირჟის ფასები. ხანდახან მხოლოდ მისი ვიჯეტი მუშაობს.', 'Share prices. Sometimes only its widget is running.');
mac('com.apple.clock', ['საათი', 'Clock'], 'tool', 'მაღვიძარა, ტაიმერი და მსოფლიო დრო.', 'Alarms, timers and world time.');
mac('com.apple.maps', ['რუკები', 'Maps'], 'tool', 'რუკა და გზის ჩვენება.', 'Maps and directions.');
mac('com.apple.passwords', ['პაროლები', 'Passwords'], 'security', 'ინახავს პაროლებს დაშიფრულად.', 'Keeps your passwords encrypted.');
mac('com.apple.systempreferences', ['სისტემის პარამეტრები', 'System Settings'], 'tool', 'კომპიუტერის პარამეტრები.', 'Settings of the computer.');
mac('com.apple.appstore', 'App Store', 'tool', 'პროგრამების მაღაზია და მათი განახლებები.', 'Store for programs and their updates.');
mac('com.apple.terminal', ['ტერმინალი', 'Terminal'], 'dev', 'ბრძანებების ფანჯარა.', 'A window for typed commands.');
mac('com.googlecode.iterm2', 'iTerm', 'dev', 'ბრძანებების ფანჯარა.', 'A window for typed commands.');
mac('com.apple.preview', 'Preview', 'office', 'სურათების და PDF დოკუმენტების სანახავი.', 'Shows pictures and PDF documents.');
mac('com.apple.textedit', 'TextEdit', 'office', 'მარტივი ტექსტური რედაქტორი.', 'Simple text editor.');
mac('com.apple.quicktimeplayerx', 'QuickTime', 'media', 'ვიდეოს დამკვრელი და ეკრანის ჩამწერი.', 'Plays video and records the screen.');
mac('com.apple.activitymonitor', 'Activity Monitor', 'tool', 'macOS-ის საკუთარი სია: ვინ რამდენ რესურსს ხარჯავს.', "macOS' own list of who uses how much.");
mac('com.apple.dt.xcode', 'Xcode', 'dev', 'iPhone-ის და Mac-ის პროგრამების შესაქმნელი.', 'Makes programs for iPhone and Mac.');
mac('com.anthropic.claude-code', 'Claude Code', 'ai', 'ხელოვნური ინტელექტი, რომელიც კოდს წერს ტერმინალიდან.', 'AI that writes code from the terminal.');
mac('com.github.githubclient', 'GitHub Desktop', 'dev', 'კოდის ცვლილებების ისტორია და გაზიარება.', 'History of code changes and sharing them.');
mac('com.figma.desktop', 'Figma', 'media', 'დიზაინის რედაქტორი.', 'Design editor.');
mac('com.figma.agent', 'Figma Agent', 'media', 'Figma-ს დამხმარე: შრიფტებს აწვდის რედაქტორს.', 'Helper of Figma: hands it the fonts.');
mac('com.nordvpn.macos', 'NordVPN', 'security', 'ინტერნეტს დაშიფრული გვირაბით გადის.', 'Goes to the internet through an encrypted tunnel.');

// Parts of macOS itself. They share one figure, and its details tell what the best known ones do.
const MAC_PARTS = {
  kernel_task: ['სისტემის გული. სითბოსგანაც იცავს: თუ ჩიპი ცხელდება, პროცესორის დროს თვითონ იკავებს.', 'The heart of the system. It also guards against heat: when the chip gets hot, it takes up processor time itself.'],
  WindowServer: ['ხატავს ყველა ფანჯარას, ჩრდილს და ანიმაციას ეკრანზე.', 'Draws every window, shadow and animation on the screen.'],
  launchd: ['პირველი პროგრამა: უშვებს ყველა დანარჩენს.', 'The first program: it starts all the others.'],
  mds: ['Spotlight: ფაილების სიას ადგენს, რომ ძებნა სწრაფი იყოს.', 'Spotlight: lists your files so that search is fast.'],
  mds_stores: ['Spotlight-ის სიის შემნახველი.', 'Keeps the list of Spotlight.'],
  mdworker_shared: ['Spotlight-ის დამხმარე: ფაილებს კითხულობს.', 'Helper of Spotlight: reads the files.'],
  Spotlight: ['ძებნის ფანჯარა (⌘ + Space).', 'The search window (⌘ + Space).'],
  Dock: ['პროგრამების ზოლი ეკრანის კიდეზე და ფანჯრების მიმოხილვა.', 'The row of programs at the edge of the screen, and Mission Control.'],
  ControlCenter: ['მენიუს ზოლის ხატულები: Wi-Fi, ხმა, ბატარეა.', 'Icons of the menu bar: Wi-Fi, sound, battery.'],
  NotificationCenter: ['შეტყობინებები და ვიჯეტები.', 'Notifications and widgets.'],
  WindowManager: ['ფანჯრების დალაგება და Stage Manager.', 'Arranges windows, and Stage Manager.'],
  loginwindow: ['შესვლის ეკრანი და შენი სესია.', 'The login screen and your session.'],
  mDNSResponder: ['საიტის სახელს მისამართად თარგმნის.', 'Translates the names of sites into addresses.'],
  coreaudiod: ['ხმას ამზადებს დინამიკისთვის ან ყურსასმენისთვის.', 'Prepares sound for the speakers or headphones.'],
  bluetoothd: ['ყურსასმენი, მაუსი და სხვა უსადენო მოწყობილობები.', 'Headphones, mouse and other wireless devices.'],
  airportd: ['Wi-Fi კავშირი.', 'The Wi-Fi connection.'],
  sharingd: ['AirDrop და Handoff.', 'AirDrop and Handoff.'],
  cloudd: ['iCloud-ის მონაცემებს ასინქრონებს.', 'Keeps iCloud data in step.'],
  bird: ['iCloud Drive-ის ფაილები.', 'Files of iCloud Drive.'],
  nsurlsessiond: ['ფონური ჩამოტვირთვები სხვა პროგრამებისთვის.', 'Downloads in the background for other programs.'],
  softwareupdated: ['macOS-ის განახლებებს ეძებს და იწერს.', 'Finds and downloads updates of macOS.'],
  XprotectService: ['macOS-ის ჩაშენებული ანტივირუსი.', 'The built-in antivirus of macOS.'],
  syspolicyd: ['ამოწმებს, უსაფრთხოა თუ არა ახალი პროგრამის გაშვება.', 'Checks whether a new program is safe to start.'],
  trustd: ['საიტების სერტიფიკატებს ამოწმებს.', 'Checks the certificates of sites.'],
  tccd: ['ნებართვები: კამერა, მიკროფონი, ფაილები.', 'Permissions: camera, microphone, files.'],
  opendirectoryd: ['მომხმარებლების და პაროლების სია.', 'The list of users and passwords.'],
  photoanalysisd: ['ფოტოებზე სახეებს და საგნებს ცნობს.', 'Recognises faces and things in your photos.'],
  mediaanalysisd: ['ფოტოებს და ვიდეოებს ფონურად აანალიზებს.', 'Looks through photos and videos in the background.'],
  triald: ['Apple-ის ახალი ფუნქციების საცდელ პარამეტრებს იწერს.', 'Downloads trial settings for new features of Apple.'],
  assistantd: ['Siri.', 'Siri.'],
  backupd: ['Time Machine-ის სარეზერვო ასლი.', 'The backup of Time Machine.'],
  powerd: ['კვება, ძილი და ბატარეა.', 'Power, sleep and battery.'],
  logd: ['სისტემის ჟურნალი.', 'The journal of the system.'],
  ReportCrash: ['ჩაჭედილი პროგრამის შესახებ ანგარიშს წერს.', 'Writes a report about a program that crashed.'],
};
const MAC_GROUP = { title: both('macOS'), kind: 'system', what: { ka: 'ოპერაციული სისტემის ასობით პატარა სამსახური: ეკრანი, ქსელი, ხმა, ძებნა, უსაფრთხოება და სხვა.', en: 'Hundreds of small services of the operating system: screen, network, sound, search, security and more.' } };

// Helpers that only exist to serve the program that started them.
const FOLLOW_PARENT = new Set(['msedgewebview2', 'conhost', 'openconsole', 'crashpad_handler', 'crashpad-handler', 'qtwebengineprocess', 'cefsharp.browsersubprocess']);

// Several exe names that people think of as one program.
const ALIAS = {};
for (const [main, others] of Object.entries({
  searchindexer: 'searchprotocolhost searchfilterhost', msmpeng: 'nissrv mpdefendercoreservice securityhealthservice securityhealthsystray',
  trustedinstaller: 'tiworker mousocoreworker usoclient wuauclt', steam: 'steamwebhelper steamservice', epicgameslauncher: 'epicwebhelper',
  eadesktop: 'eabackgroundservice', memu: 'memuheadless memuconsole memusvc', gamebar: 'gamebarftserver gamingservices gamingservicesnet xboxpcapp xboxpcappft',
  powershell: 'pwsh windowsterminal cmd bash', vmmem: 'vmmemwsl vmcompute', python: 'pythonw', onedrive: 'filecoauth', rvrvpngui: 'rvcontrolsvc',
  nvcontainer: 'nvdisplay.container nvbroadcast nvsphelper64', system: 'registry memcompression',
})) for (const o of others.split(' ')) ALIAS[o] = main;
Object.assign(ALIAS, { 'memory compression': 'system', 'nvidia overlay': 'nvcontainer', 'nvidia app': 'nvcontainer', 'nvidia share': 'nvcontainer', 'com.docker.backend': 'docker desktop' });

const WINDOWS_GROUP = { title: both('Windows'), kind: 'system', what: { ka: 'ოპერაციული სისტემის ათობით პატარა სამსახური: ქსელი, ხმა, საათი, ბეჭდვა და სხვა.', en: 'Dozens of small services of the operating system: network, sound, clock, printing and more.' } };
const SELF_GROUP = { title: both('PC Pulse'), kind: 'self', what: { ka: 'სწორედ ეს ეკრანი, რომელსაც ახლა უყურებ. დათვალიერებაც ხარჯავს ცოტა რესურსს.', en: 'The very screen you are looking at. Watching costs a little, too.' } };
const unknown = company => (company
  ? { ka: `პროგრამა. შემქმნელი: ${company}.`, en: `A program made by ${company}.` }
  : { ka: 'პროგრამა, რომელზეც აღწერა ჯერ არ გვაქვს.', en: 'A program we have no description for yet.' });

module.exports = { APPS, FOLLOW_PARENT, ALIAS, WINDOWS_GROUP, SELF_GROUP, MAC_ID, MAC_APPS, MAC_PARTS, MAC_GROUP, both, unknown };
