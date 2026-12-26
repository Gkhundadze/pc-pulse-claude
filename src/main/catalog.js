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

module.exports = { APPS, FOLLOW_PARENT, ALIAS, WINDOWS_GROUP, SELF_GROUP, both, unknown };
