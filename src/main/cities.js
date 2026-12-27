'use strict';
// Routers carry the city in their names: "ffm-bb1-link.ip.twelve99.net" stands in Frankfurt. Airport codes are read from
// any operator; codes that only one operator uses are listed with it. A city found this way still has to pass the time
// check in paths.js: light cannot reach it faster than physics allows.
// [English, Georgian, country, latitude, longitude, codes]
const CITIES = [
  ['Tbilisi', 'თბილისი', 'GE', 41.7, 44.8, 'tbs tbilisi'], ['Batumi', 'ბათუმი', 'GE', 41.6, 41.6, 'bus batumi'], ['Yerevan', 'ერევანი', 'AM', 40.2, 44.5, 'evn yerevan'], ['Baku', 'ბაქო', 'AZ', 40.4, 49.9, 'gyd baku'],
  ['Istanbul', 'სტამბოლი', 'TR', 41.0, 29.0, 'ist saw istanbul'], ['Ankara', 'ანკარა', 'TR', 39.9, 32.9, 'esb ankara'], ['Izmir', 'იზმირი', 'TR', 38.4, 27.1, 'adb izmir'],
  ['Sofia', 'სოფია', 'BG', 42.7, 23.3, 'sof sofia'], ['Varna', 'ვარნა', 'BG', 43.2, 27.9, 'var varna'], ['Bucharest', 'ბუქარესტი', 'RO', 44.4, 26.1, 'otp buh bucharest'], ['Athens', 'ათენი', 'GR', 38.0, 23.7, 'ath athens'], ['Thessaloniki', 'სალონიკი', 'GR', 40.6, 22.9, 'skg'],
  ['Belgrade', 'ბელგრადი', 'RS', 44.8, 20.5, 'beg belgrade'], ['Zagreb', 'ზაგრები', 'HR', 45.8, 16.0, 'zag zagreb'], ['Budapest', 'ბუდაპეშტი', 'HU', 47.5, 19.0, 'bud budapest'], ['Vienna', 'ვენა', 'AT', 48.2, 16.4, 'vie vienna'], ['Bratislava', 'ბრატისლავა', 'SK', 48.1, 17.1, 'bts bratislava'],
  ['Prague', 'პრაღა', 'CZ', 50.1, 14.4, 'prg prague'], ['Warsaw', 'ვარშავა', 'PL', 52.2, 21.0, 'waw warsaw'], ['Poznan', 'პოზნანი', 'PL', 52.4, 16.9, 'poz poznan'], ['Kyiv', 'კიევი', 'UA', 50.5, 30.5, 'kbp iev kyiv kiev'], ['Chisinau', 'კიშინიოვი', 'MD', 47.0, 28.9, 'kiv chisinau'],
  ['Frankfurt', 'ფრანკფურტი', 'DE', 50.1, 8.7, 'fra frankfurt frnkge'], ['Munich', 'მიუნხენი', 'DE', 48.1, 11.6, 'muc munich mnchge'], ['Dusseldorf', 'დიუსელდორფი', 'DE', 51.2, 6.8, 'dus duesseldorf dusseldorf dsdfge'], ['Hamburg', 'ჰამბურგი', 'DE', 53.6, 10.0, 'ham hamburg'], ['Berlin', 'ბერლინი', 'DE', 52.5, 13.4, 'ber txl berlin'], ['Nuremberg', 'ნიურნბერგი', 'DE', 49.5, 11.1, 'nue nbg nuremberg'], ['Falkenstein', 'ფალკენშტაინი', 'DE', 50.5, 12.4, 'fsn falkenstein'],
  ['Zurich', 'ციურიხი', 'CH', 47.4, 8.5, 'zrh zurich'], ['Geneva', 'ჟენევა', 'CH', 46.2, 6.1, 'gva geneva'], ['Milan', 'მილანი', 'IT', 45.5, 9.2, 'mil mxp lin milan mlanit'], ['Rome', 'რომი', 'IT', 41.9, 12.5, 'fco rome'], ['Palermo', 'პალერმო', 'IT', 38.1, 13.4, 'pmo palermo'], ['Bari', 'ბარი', 'IT', 41.1, 16.9, 'bri'],
  ['Paris', 'პარიზი', 'FR', 48.9, 2.35, 'par cdg paris parsfr'], ['Marseille', 'მარსელი', 'FR', 43.3, 5.4, 'mrs marseille'], ['Lyon', 'ლიონი', 'FR', 45.8, 4.8, 'lys lyon'], ['Madrid', 'მადრიდი', 'ES', 40.4, -3.7, 'mad madrid mdrdsp'], ['Barcelona', 'ბარსელონა', 'ES', 41.4, 2.2, 'bcn barcelona'], ['Lisbon', 'ლისაბონი', 'PT', 38.7, -9.1, 'lis lisbon'],
  ['Amsterdam', 'ამსტერდამი', 'NL', 52.4, 4.9, 'ams amsterdam amstnl'], ['Brussels', 'ბრიუსელი', 'BE', 50.85, 4.35, 'bru brussels'], ['Luxembourg', 'ლუქსემბურგი', 'LU', 49.6, 6.1, 'lux luxembourg'], ['London', 'ლონდონი', 'GB', 51.5, -0.1, 'lon lhr lcy london londen'], ['Manchester', 'მანჩესტერი', 'GB', 53.5, -2.2, 'man manchester'], ['Dublin', 'დუბლინი', 'IE', 53.3, -6.3, 'dub dublin'],
  ['Copenhagen', 'კოპენჰაგენი', 'DK', 55.7, 12.6, 'cph copenhagen'], ['Stockholm', 'სტოკჰოლმი', 'SE', 59.3, 18.1, 'sto arn stockholm'], ['Oslo', 'ოსლო', 'NO', 59.9, 10.8, 'osl oslo'], ['Helsinki', 'ჰელსინკი', 'FI', 60.2, 24.9, 'hel helsinki'], ['Hamina', 'ჰამინა', 'FI', 60.6, 27.2, 'hmn'], ['Tallinn', 'ტალინი', 'EE', 59.4, 24.8, 'tll tallinn'], ['Riga', 'რიგა', 'LV', 56.9, 24.1, 'rix riga'], ['Vilnius', 'ვილნიუსი', 'LT', 54.7, 25.3, 'vno vilnius'],
  ['Moscow', 'მოსკოვი', 'RU', 55.8, 37.6, 'svo dme msk moscow'], ['Saint Petersburg', 'სანქტ-პეტერბურგი', 'RU', 59.9, 30.3, 'led spb'], ['Dubai', 'დუბაი', 'AE', 25.2, 55.3, 'dxb dubai'], ['Tel Aviv', 'თელ-ავივი', 'IL', 32.1, 34.8, 'tlv telaviv'], ['Cairo', 'კაირო', 'EG', 30.0, 31.2, 'cai cairo'], ['Johannesburg', 'იოჰანესბურგი', 'ZA', -26.2, 28.0, 'jnb johannesburg'],
  ['Mumbai', 'მუმბაი', 'IN', 19.1, 72.9, 'bom mumbai'], ['Delhi', 'დელი', 'IN', 28.6, 77.2, 'del delhi'], ['Chennai', 'ჩენაი', 'IN', 13.1, 80.3, 'maa chennai'], ['Singapore', 'სინგაპური', 'SG', 1.35, 103.8, 'sin singapore sngpsi'], ['Hong Kong', 'ჰონგკონგი', 'HK', 22.3, 114.2, 'hkg hongkong newthk'], ['Taipei', 'ტაიპეი', 'TW', 25.0, 121.5, 'tpe taipei'],
  ['Tokyo', 'ტოკიო', 'JP', 35.7, 139.7, 'tyo nrt hnd tokyo tokyjp'], ['Osaka', 'ოსაკა', 'JP', 34.7, 135.5, 'kix osa osaka osakjp'], ['Seoul', 'სეული', 'KR', 37.6, 127.0, 'icn sel seoul'], ['Beijing', 'პეკინი', 'CN', 39.9, 116.4, 'pek beijing'], ['Shanghai', 'შანხაი', 'CN', 31.2, 121.5, 'pvg shanghai'], ['Sydney', 'სიდნეი', 'AU', -33.9, 151.2, 'syd sydney'], ['Melbourne', 'მელბურნი', 'AU', -37.8, 145.0, 'mel melbourne'],
  ['New York', 'ნიუ-იორკი', 'US', 40.7, -74.0, 'nyc jfk lga ewr newyork newark nycmny nwrknj'], ['Ashburn', 'ეშბერნი', 'US', 39.0, -77.5, 'iad ash ashburn asbnva'], ['Reston', 'რესტონი', 'US', 38.95, -77.35, 'reston'], ['Boston', 'ბოსტონი', 'US', 42.4, -71.1, 'bos boston'], ['Atlanta', 'ატლანტა', 'US', 33.7, -84.4, 'atl atlanta atlnga'], ['Miami', 'მაიამი', 'US', 25.8, -80.2, 'mia miami miamfl'], ['Chicago', 'ჩიკაგო', 'US', 41.9, -87.6, 'chi ord chicago chcgil'],
  ['Dallas', 'დალასი', 'US', 32.8, -96.8, 'dfw dal dallas dllstx'], ['Houston', 'ჰიუსტონი', 'US', 29.8, -95.4, 'hou iah houston hstntx'], ['Denver', 'დენვერი', 'US', 39.7, -105.0, 'den denver dnvrco'], ['Phoenix', 'ფინიქსი', 'US', 33.4, -112.1, 'phx phoenix'], ['Los Angeles', 'ლოს-ანჯელესი', 'US', 34.1, -118.2, 'lax losangeles lsanca'], ['San Jose', 'სან-ხოსე', 'US', 37.3, -121.9, 'sjc sanjose snjsca'], ['San Francisco', 'სან-ფრანცისკო', 'US', 37.8, -122.4, 'sfo sanfrancisco snfcca'], ['Palo Alto', 'პალო-ალტო', 'US', 37.4, -122.1, 'pao paloalto'],
  ['Seattle', 'სიეტლი', 'US', 47.6, -122.3, 'sea seattle sttlwa'], ['Portland', 'პორტლენდი', 'US', 45.5, -122.7, 'pdx portland'], ['Salt Lake City', 'სოლტ-ლეიკ-სიტი', 'US', 40.8, -111.9, 'slc saltlakecity'], ['Kansas City', 'კანზას-სიტი', 'US', 39.1, -94.6, 'mci kansascity'],
  ['Toronto', 'ტორონტო', 'CA', 43.7, -79.4, 'yyz tor toronto'], ['Montreal', 'მონრეალი', 'CA', 45.5, -73.6, 'yul montreal'], ['Sao Paulo', 'სან-პაულუ', 'BR', -23.5, -46.6, 'gru saopaulo'],
].map(([en, ka, cc, lat, lon, codes]) => ({ id: en, name: { en, ka }, cc, at: [lat, lon], codes: codes.split(' ') }));
const byName = new Map(CITIES.map(c => [c.id, c]));
const CODES = new Map(CITIES.flatMap(c => c.codes.map(k => [k, c])));

// Codes of one operator. Those of cw.net were checked by measuring the time to these routers from the cities themselves.
const OWN = {
  'twelve99.net': 'win:Vienna ffm:Frankfurt prs:Paris rest:Reston ldn:London nyk:New York adm:Amsterdam s:Stockholm hbg:Hamburg kbn:Copenhagen mno:Milan mei:Marseille mai:Miami dls:Dallas snge:Singapore sjo:San Jose war:Warsaw hnk:Hong Kong palo:Palo Alto mcn:Munich mow:Moscow tky:Tokyo hls:Helsinki prag:Prague tln:Tallinn oso:Oslo bpt:Budapest zgb:Zagreb sfia:Sofia hou:Houston riga:Riga zch:Zurich toro:Toronto bost:Boston ddf:Dusseldorf buca:Bucharest dln:Dublin kanc:Kansas City motl:Montreal nug:Nuremberg brx:Brussels brat:Bratislava salt:Salt Lake City',
  'cw.net': 'tuz:Istanbul mlu:Milan mle:Milan pat:Paris nyh:New York nyk:New York lnd:London',
};
for (const k in OWN) OWN[k] = new Map(OWN[k].split(/ (?=[a-z0-9]+:)/).map(x => { const [c, n] = x.split(':'); return [c, byName.get(n)]; }));
const WORDS = new Set(['bus', 'var', 'lin', 'saw', 'led', 'del', 'man', 'bri', 'sel', 'tor', 'par', 'mil', 'ham', 'msk', 'maa']); // also ordinary parts of a name: only trusted with a number behind them

function cityOf(name) {
  if (!name) return null;
  const labels = name.toLowerCase().split('.'), own = Object.entries(OWN).find(([d]) => name.endsWith(`.${d}`))?.[1];
  const parts = labels.slice(0, -2).flatMap(l => l.split(/[-_]/)).reverse(); // the place usually stands closest to the company's own name
  for (const p of parts) {
    const code = /^([a-z]+)\d*(?:[a-z]\d+)?$/.exec(p)?.[1];
    const c = code && (own?.get(code) ?? (WORDS.has(code) && code === p ? null : CODES.get(code)));
    if (c) return c;
  }
  return null;
}

// Internet exchanges: buildings where networks meet. Address ranges from peeringdb.com, December 2026.
const EXCHANGES = [
  ['Equinix Ashburn', 'Ashburn', '206.126.236.0/22 2001:504:0:2::/64'], ['Equinix Chicago', 'Chicago', '208.115.136.0/23 2001:504:0:4::/64'], ['Equinix New York', 'New York', '198.32.118.0/24 198.32.119.0/24 2001:504:f::/64'],
  ['SIX Seattle', 'Seattle', '206.81.80.0/22 2001:504:16::/64'], ['LINX', 'London', '195.66.224.0/21 2001:7f8:4::/64 195.66.236.0/22 2001:7f8:4:1::/64'], ['AMS-IX', 'Amsterdam', '80.249.208.0/21 2001:7f8:1::/64'],
  ['JPIX', 'Tokyo', '210.171.224.0/23 2001:de8:8::/64'], ['DE-CIX Frankfurt', 'Frankfurt', '80.81.192.0/21 2001:7f8::/64'], ['MIX-IT', 'Milan', '217.29.64.0/21 2001:7f8:b:100::/64'],
  ['HKIX', 'Hong Kong', '123.255.88.0/21 2001:7fa:0:1::/64'], ['VIX', 'Vienna', '193.203.0.0/23 2001:7f8:30::/64'], ['BIX', 'Budapest', '193.188.137.0/24 2001:7f8:35::/64'],
  ['SwissIX', 'Zurich', '91.206.52.0/23 2001:7f8:24::/64'], ['ESpanix', 'Madrid', '193.149.0.0/23 2001:7f8:f::/64'],
  ['Netnod', 'Stockholm', '194.68.123.0/24 2001:7f8:d:ff::/64 195.245.240.0/24 2001:7f8:d:fc::/64 194.68.128.0/24 2001:7f8:d:fe::/64 195.69.119.0/24 2001:7f8:d:fb::/64'], ['NIX.CZ', 'Prague', '91.210.16.0/22 2001:7f8:14::/64'],
  ['DE-CIX Hamburg', 'Hamburg', '185.1.210.0/23 2001:7f8:3d::/64'], ['JPNAP Tokyo', 'Tokyo', '210.173.176.0/23 2001:7fa:7:1::/64'], ['MSK-IX Moscow', 'Moscow', '195.208.208.0/21 2001:7f8:20:101::/64'],
  ['Any2West', 'Los Angeles', '206.72.210.0/23 2001:504:13::/64'], ['Equinix Singapore', 'Singapore', '27.111.228.0/22 2001:de8:4::/64'], ['Equinix Tokyo', 'Tokyo', '203.190.230.0/23 2001:de8:5::/64'],
  ['DE-CIX Munich', 'Munich', '185.1.208.0/23 2001:7f8:44::/64'], ['Equinix Paris', 'Paris', '195.42.144.0/23 2001:7f8:43::/64'], ['InterLAN', 'Bucharest', '86.104.125.0/24 2001:7f8:64:225::/64'],
  ['B-IX', 'Sofia', '185.1.30.0/24 2001:7f8:8e:4::/64'], ['DTEL-IX', 'Kyiv', '193.25.180.0/23 2001:7f8:63::/64'], ['BIX.BG', 'Sofia', '193.169.198.0/23 2001:7f8:58::/64'],
  ['France-IX Paris', 'Paris', '37.49.236.0/22 2001:7f8:54::/64'], ['UAE-IX', 'Dubai', '185.1.8.0/24 2001:7f8:73::/64'], ['NetIX', 'Sofia', '185.1.226.0/23 2001:67c:29f0::/64'],
  ['DE-CIX New York', 'New York', '206.82.104.0/22 2001:504:36::/64'], ['ArmIX', 'Yerevan', '91.218.7.0/25 2001:7f8:94::/64'], ['DE-CIX Marseille', 'Marseille', '185.1.47.0/24 2001:7f8:36::/64'],
  ['DE-CIX Istanbul', 'Istanbul', '185.1.48.0/24 2001:7f8:3f::/64'], ['DE-CIX Dusseldorf', 'Dusseldorf', '185.1.170.0/23 2001:7f8:9e::/64'], ['DE-CIX Madrid', 'Madrid', '185.1.192.0/23 2001:7f8:a0::/64'],
  ['Equinix Frankfurt', 'Frankfurt', '185.1.102.0/24 2001:7f8:bd::/64'], ['IXP.ge', 'Tbilisi', '185.1.224.0/24 2001:7f8:11e::/64'],
];
const net = require('node:net');
const ranges = new net.BlockList(), found = new Map();
const LANS = EXCHANGES.map(([name, city, list]) => {
  const b = new net.BlockList();
  for (const p of list.split(' ')) { const [ip, bits] = p.split('/'), f = net.isIPv6(ip) ? 'ipv6' : 'ipv4'; b.addSubnet(ip, +bits, f); ranges.addSubnet(ip, +bits, f); }
  return { name, city: byName.get(city), b };
});
function exchangeOf(ip) {
  const f = net.isIPv6(ip) ? 'ipv6' : net.isIPv4(ip) ? 'ipv4' : null;
  if (!f || !ranges.check(ip, f)) return null;
  if (!found.has(ip)) found.set(ip, LANS.find(l => l.b.check(ip, f)));
  return found.get(ip);
}

module.exports = { CITIES, cityOf, exchangeOf };
