// Setzt die Stadt zurueck: alle Zuschauerhaeuser abreissen, Grundstuecke wieder FREI, Liste und Punkte auf 0.
// Gemeinschaftsbauten, Bonus-Bauten (Riesenrad, Tierpark, Burger-Bude) und ihre reservierten Plaetze bleiben.
// NUR bei gestopptem Spielprogramm starten, vorher Sicherung machen! Aufruf: node tools/stadt-reset.mjs
import fs from 'fs';
import { Minecraft } from '../src/minecraft.js';
import { plotCenter, clearPlotCommands, roadCommands, lampCommands, freePlotDecoration, HALF } from '../src/city.js';
import { freeSignCommand } from '../src/builder.js';

const cfg = JSON.parse(fs.readFileSync(new URL('../config.json', import.meta.url)));
const saveUrl = new URL('../data/save.json', import.meta.url);
const s = JSON.parse(fs.readFileSync(saveUrl));
const mc = new Minecraft(cfg.rcon, () => {});
const plots = Object.values(s.players).filter((p) => p.plot !== null).map((p) => p.plot).sort((a, b) => a - b);
console.log(`Reisse ${plots.length} Haeuser ab ...`);
let n0 = 0;
for (const n of plots) {
  const { x: cx, z: cz } = plotCenter(n);
  const a = cx - HALF - 5, b = cx + HALF + 5, e = cz - HALF - 5, f = cz + HALF + 5;
  await mc.send(`forceload add ${a} ${e} ${b} ${f}`);
  await mc.sendAll(roadCommands(cx, cz));
  await mc.sendAll(clearPlotCommands(cx, cz));
  await mc.sendAll(lampCommands(cx, cz));
  await mc.sendAll(freePlotDecoration(cx, cz, n));
  await mc.sendAll([`kill @e[tag=mc_plot_${n}]`, `kill @e[tag=mc_pet_${n}]`, `kill @e[tag=mc_gift_pet_${n}]`, `kill @e[tag=mc_pcar_${n}]`, `kill @e[tag=mc_flag_${n}]`, freeSignCommand(cx, cz, n)]);
  await mc.send(`forceload remove ${a} ${e} ${b} ${f}`);
  if (++n0 % 20 === 0) console.log(`  ${n0}/${plots.length}`);
}
// Ehren-Statuen und Krone vom alten Top-Spieler weg
await mc.send('kill @e[tag=mc_crown]');
for (let i = 0; i < 8; i++) await mc.send(`kill @e[tag=mc_statue_${i}]`);
await mc.send('kill @e[type=item]');

// Spielstand: Liste auf 0, Stadt-Zaehler zurueck, Bauten und reservierte Plaetze behalten
s.players = {};
s.nextPlot = 0;
s.crownFor = null;
s.totals = { coins: 0, likes: 0 };
delete s.likeGoal;
delete s.stay;
fs.writeFileSync(saveUrl, JSON.stringify(s));
console.log(`Fertig: ${n0} Haeuser abgerissen, Liste geleert.`);
process.exit(0);
