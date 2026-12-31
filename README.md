# PC Pulse

Your computer from the inside, in real time. A laptop stands in the centre, the running programs float around it, and the Earth behind it is the internet. The streams between them are driven by live measurements.

Every program has its own colour and its own stream. You can follow it from the program through the network card, the router, your internet provider and the networks in between to the server.

## Run the ready-made version (portable)

1. Download `PC-Pulse-…-win-x64-portable.zip` from the [Releases](../../releases/latest) page.
2. Extract the whole folder.
3. Open `PC Pulse.exe`. There is nothing to install.

You need 64-bit Windows 10 or 11. The app is not code-signed, so Windows may show a warning the first time: click "More info", then "Run anyway".

The interface starts in Georgian. To switch to English, move the mouse and click `EN` in the top bar.

## Run in development mode

You need:

- 64-bit Windows 10 or 11
- [Node.js](https://nodejs.org) 22.12 or newer
- [Git](https://git-scm.com)

There is no C# compiler to install: the build uses the one that ships with Windows.

```
git clone https://github.com/Gkhundadze/pc-pulse-claude.git
cd pc-pulse-claude
npm install
npm run build
npm start
```

Close the ready-made version first. Both share the same settings, and only one can run at a time.

| Command | What it does |
|---|---|
| `npm run build` | Builds everything: the C# collector, the IP database and the interface |
| `npm run app` | Builds only the interface (after a change in `src/renderer`) |
| `npm start` | Starts the app |
| `npm test` | Runs the tests |
| `npm run package` | Makes the ready-made version: `release\PC Pulse-win32-x64` and the portable zip |
| `npm run package` on a Mac | Makes `release/PC Pulse-darwin-arm64/PC Pulse.app` for Apple chips. Copy it to Applications. It is signed without a developer account, so another Mac will warn about it |

Where things are:

- `collector/` gathers the measurements (C#)
- `src/main/` groups them into programs and writes the activity feed
- `src/renderer/` draws the scene (Three.js)
- `scripts/` holds the build scripts

## Controls

| Action | What it does |
|---|---|
| Drag with the left mouse button | Turn the view |
| Drag with the right mouse button | Slide the view |
| Mouse wheel | Move closer or further away |
| `W A S D`, `Q E`, arrow keys | Move through the scene; `Q` and `E` go down and up |
| Click on an object | Fly to it and show its details |
| `Esc` | Back to the starting view |
| `1` `2` `3` | Animation: Highway, Galaxy, Circuit |
| `C` | Chill mode |
| `H` | Hide the panels |
| `F11` | Full screen or window |

The top bar appears when you move the mouse. It has the three animations, help, starting view, chill mode, automatic orbit, panels, language (Georgian and English), monitor, full screen, minimise and quit. The animations and chill mode are also in the tray icon menu.

## What you see

- **Streams:** a packet keeps the colour of its program all the way. Comets come in, arrows go out. The brighter and thicker the line, the more traffic it carries. Click on a program, or point at its row in the right panel, to single out its stream.
- **Stations:** the network card, the router and the provider each have one port per program. A port flashes when a packet of that program passes.
- **The way to the server:** data rarely goes straight from the provider to a server. The app measures the way and draws a station for every network it finds. The shape shows the purpose: a transit carrier, an internet exchange, the entrance to a company, a nearby copy (CDN), a data centre, a load balancer. Click on the Earth to see them up close, on a station to see who passes through it, or on a server in a program's panel to see its way step by step.
- **The board:** copper lines join the parts, and light runs along them as the parts work. There is one column per processor thread; the cells of the memory chips show how full they are, and so do those of the graphics memory and the disk. Point at a small part or a line to read what it is.
- **Who is doing what:** in the right panel every program keeps its own row, and only the words and the number in it change. Warnings stay at the bottom until their reason is gone.
- Programs that are not on the screen share one grey line.

## Three animations

There is one ring road around the laptop. Data joins it and leaves at its own exit, and every program has its own lane.

- **Highway:** glass pipes with figures moving inside.
- **Galaxy:** star dust. The denser the dust, the more data there is.
- **Circuit:** neon traces on the floor and walls of light.

When there is a lot of data, the number of figures is capped to keep the picture readable. The panels show the actual numbers.

**Chill mode** draws about 30 frames a second at a lower resolution, without reflections and with fewer particles. If the graphics card stays above 92% load, the app switches to it by itself for as long as that lasts.

## What is exact and what is estimated

- **Exact:** processor, memory, graphics card, total disk and network speed, packet counts, Wi-Fi signal, the list of connections.
- **Estimated (`≈`):** how much traffic or disk activity belongs to each program. Windows does not tell this without administrator rights. "Exact mode" asks for those rights and reads the real numbers.
- **Country and company** come from the IP address, using a built-in database. They can be wrong.
- **Stations on the way** are found with a traceroute. Their cities come from the names of the routers and are checked against the response time, because light cannot arrive faster than physics allows. Some routers do not answer or do not say where they are, so the map is an approximation. "Or further" means that the last known city is shown and the server may be behind it.
- **Provider:** the first public address on the way out, looked up in the same database. If it cannot be found, the station has no name and stands in the country set in Windows.
- **Schematic:** the place and look of the router, the look of the board and the layout of its parts, and the exact spot of the provider. When the city of a station or a server is unknown, it stands in or near the middle of its country; stations in the same city stand side by side. The light on the memory, power and chipset lines follows the load of the processor and the devices, because Windows does not measure those lines; the BIOS and sound lines only glimmer.

## What the app sends

The app collects nothing and has no server of its own. It does not read the contents of packets or the name of your Wi-Fi network. It sends three things:

- **To find the provider:** a few empty ping packets towards a server your computer is already connected to, every 10 minutes and more often until it has an answer. They normally go no further than the provider.
- **To find the stations:** empty ping packets (a traceroute) to the servers your programs are already connected to. It measures at most two servers at a time, and each one about every 30 minutes while a program is connected to it.
- **To read the names of the routers and servers on the way:** ordinary reverse lookups through the DNS server set in Windows.

To switch off the last two, right-click the tray icon and clear "Measure the way to the servers". The lines then go straight to the country from the database.

## Credits

- Earth images: Solar System Scope, CC BY 4.0
- IP addresses: ip-location-db (CC0), RouteViews and DB-IP data, CC BY 4.0
- Countries: world-countries, ODbL
- Font: FiraGO, SIL OFL 1.1
- three.js and Electron, MIT
