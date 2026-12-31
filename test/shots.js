'use strict';
// PULSE_SHOTS="outDir;steps.json" drives the real window and takes screenshots, for checking the design.
// Step: { at: seconds, input: [Electron input events], js: "expression to print", wait: seconds, name: "file" }
const fs = require('node:fs');
const path = require('node:path');

exports.run = async (win, app) => {
  const [dir, list] = process.env.PULSE_SHOTS.split(';');
  const t0 = Date.now(), steps = JSON.parse(fs.readFileSync(list, 'utf8'));
  // Whatever happens, no window is left running: a forgotten one looks like a program of its own and takes power.
  setTimeout(() => app.exit(1), (60 + steps.reduce((v, s) => Math.max(v, s.at ?? 0) + (s.wait ?? 0), 0)) * 1000);
  try {
  await new Promise(r => win.webContents.once('did-finish-load', r));
  for (const step of steps) {
    await new Promise(r => setTimeout(r, Math.max(0, step.at * 1000 - (Date.now() - t0))));
    for (const e of step.input ?? []) { win.webContents.sendInputEvent(e); await new Promise(r => setTimeout(r, e.hold ?? 16)); } // real mouse and keyboard events
    if (step.js) console.log(step.name, JSON.stringify(await win.webContents.executeJavaScript(step.js)));
    if (step.wait) await new Promise(r => setTimeout(r, step.wait * 1000));
    if (step.name) fs.writeFileSync(path.join(dir, `${step.name}.png`), (await win.webContents.capturePage()).toPNG());
  }
  } catch (e) { console.error(e); app.exit(1); }
  app.quit();
};
