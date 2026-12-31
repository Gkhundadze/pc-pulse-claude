'use strict';
// Words of the menus and messages outside the window. The screen itself has its own in src/renderer/i18n.js.
const STR = {
  ka: { show: 'ჩვენება', hide: 'დამალვა', screen: 'ეკრანი', main: 'მთავარი', exact: 'ზუსტი რეჟიმი (ადმინისტრატორი)', chill: 'ჩილ რეჟიმი (ნაკლები დატვირთვა)', trace: 'სერვერებამდე გზის გაზომვა', anim: 'ანიმაცია', modes: { road: 'მაგისტრალი', galaxy: 'გალაქტიკა', circuit: 'მიკროსქემა' }, boot: 'Windows-თან ერთად ჩართვა', quit: 'გამოსვლა',
    errors: { denied: 'ნებართვა არ გაიცა, ამიტომ ვრჩებით დაახლოებით რეჟიმში.', failed: 'ზუსტი რეჟიმი ვერ ჩაირთო. Windows-ის კოდი: ', fatal: 'მონაცემების შემგროვებელი ვერ ჩაირთო:' },
    mac: { about: 'PC Pulse-ის შესახებ', hideApp: 'PC Pulse-ის დამალვა', others: 'სხვების დამალვა', all: 'ყველას ჩვენება', quitApp: 'PC Pulse-იდან გამოსვლა', view: 'ხედი', finish: 'Mac-ის ფერი', lidShown: 'სახელი სახურავზე', finishes: { starlight: 'Starlight', midnight: 'Midnight', silver: 'Silver', space: 'Space Gray', black: 'Space Black', sky: 'Sky Blue', gold: 'Gold', blue: 'ლურჯი', green: 'მწვანე', pink: 'ვარდისფერი', yellow: 'ყვითელი', orange: 'ნარინჯისფერი', purple: 'იისფერი' }, lang: 'Switch to English', full: 'სრული ეკრანი ან ფანჯარა', window: 'ფანჯარა', close: 'ფანჯრის დამალვა', min: 'ჩაკეცვა' } },
  en: { show: 'Show', hide: 'Hide', screen: 'Screen', main: 'main', exact: 'Exact mode (administrator)', chill: 'Chill mode (lighter load)', trace: 'Measure the way to the servers', anim: 'Animation', modes: { road: 'Highway', galaxy: 'Galaxy', circuit: 'Circuit' }, boot: 'Start with Windows', quit: 'Quit',
    errors: { denied: 'Permission was not given, so figures per program stay approximate.', failed: 'Exact mode did not start. Windows code: ', fatal: 'The data collector did not start:' },
    mac: { about: 'About PC Pulse', hideApp: 'Hide PC Pulse', others: 'Hide Others', all: 'Show All', quitApp: 'Quit PC Pulse', view: 'View', finish: 'Colour of the Mac', lidShown: 'Name on the Lid', finishes: { starlight: 'Starlight', midnight: 'Midnight', silver: 'Silver', space: 'Space Gray', black: 'Space Black', sky: 'Sky Blue', gold: 'Gold', blue: 'Blue', green: 'Green', pink: 'Pink', yellow: 'Yellow', orange: 'Orange', purple: 'Purple' }, lang: 'ქართულად', full: 'Full Screen or Window', window: 'Window', close: 'Hide Window', min: 'Minimise' } },
};

// The same words on both systems, only the name of the system differs.
const strings = mac => (mac ? JSON.parse(JSON.stringify(STR).replaceAll('Windows', 'macOS')) : STR);

module.exports = { strings };
