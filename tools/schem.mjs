// Schematic-Generator fuer MEMEcity (Paper 1.15.2, WorldEdit).
// Erzeugt Sponge-Schematics v2 (.schem), die WorldEdit mit //schem load + //paste einfuegt.
//
// Nutzung im Bau-Skript:
//   import { Bau } from '../schem.mjs';
//   const b = new Bau();
//   b.fill(0,0,0, 8,0,8, 'cobblestone');
//   b.set(4,1,0, 'oak_door[facing=north,half=lower]');
//   b.speichern('haus.schem');
//
// Kommandozeile:
//   node tools/schem.mjs --pruefen datei.schem              Groesse, Blockzahl, Palette
//   node tools/schem.mjs --vorschau datei.schem [ausgabe]   PNG mit Draufsicht, Vorder- und Seitenansicht
import fs from 'node:fs';
import zlib from 'node:zlib';

const DATA_VERSION = 2230; // Minecraft 1.15.2

// ---------- Bau ----------
export class Bau {
  constructor() { this.bloecke = new Map(); this.zufall = mulberry32(12345); }
  static key(x, y, z) { return `${x},${y},${z}`; }
  norm(b) { return b.includes(':') ? b : 'minecraft:' + b; }

  set(x, y, z, block) {
    if (block == null) return;
    if (Array.isArray(block)) block = this.waehle(block);
    if (block === 'air' || block === 'minecraft:air') { this.bloecke.delete(Bau.key(x, y, z)); return; }
    this.bloecke.set(Bau.key(x, y, z), this.norm(block));
  }
  get(x, y, z) { return this.bloecke.get(Bau.key(x, y, z)) || null; }
  loesche(x, y, z) { this.bloecke.delete(Bau.key(x, y, z)); }

  // block: Name, Liste [[name, gewicht], ...] fuer Zufallsmix, oder Funktion (x,y,z) => name
  fill(x1, y1, z1, x2, y2, z2, block) {
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++)
      for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++)
        for (let z = Math.min(z1, z2); z <= Math.max(z1, z2); z++)
          this.set(x, y, z, typeof block === 'function' ? block(x, y, z) : block);
  }
  // nur die Aussenwaende eines Quaders (ohne Boden/Decke)
  waende(x1, y1, z1, x2, y2, z2, block) {
    this.fill(x1, y1, z1, x2, y2, z1, block); this.fill(x1, y1, z2, x2, y2, z2, block);
    this.fill(x1, y1, z1, x1, y2, z2, block); this.fill(x2, y1, z1, x2, y2, z2, block);
  }
  waehle(liste) {
    const summe = liste.reduce((s, e) => s + (Array.isArray(e) ? e[1] : 1), 0);
    let r = this.zufall() * summe;
    for (const e of liste) { const [n, w] = Array.isArray(e) ? e : [e, 1]; if ((r -= w) <= 0) return n; }
    return Array.isArray(liste.at(-1)) ? liste.at(-1)[0] : liste.at(-1);
  }

  grenzen() {
    let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const k of this.bloecke.keys()) {
      const p = k.split(',').map(Number);
      for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], p[i]); max[i] = Math.max(max[i], p[i]); }
    }
    return { min, max };
  }

  // Ursprung (0,0,0) des Baus = Einfuegepunkt beim //paste (Spielerposition).
  speichern(datei) {
    const { min, max } = this.grenzen();
    const W = max[0] - min[0] + 1, H = max[1] - min[1] + 1, L = max[2] - min[2] + 1;
    if (W > 32767 || H > 32767 || L > 32767) throw new Error('Bau zu gross');
    const palette = new Map([['minecraft:air', 0]]);
    const daten = [];
    for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const b = this.bloecke.get(Bau.key(x + min[0], y + min[1], z + min[2])) || 'minecraft:air';
      if (!palette.has(b)) palette.set(b, palette.size);
      let v = palette.get(b);
      while (v & ~0x7f) { daten.push((v & 0x7f) | 0x80); v >>>= 7; }
      daten.push(v);
    }
    const pal = {}; for (const [n, i] of palette) pal[n] = { t: 3, v: i };
    const root = {
      Version: { t: 3, v: 2 }, DataVersion: { t: 3, v: DATA_VERSION },
      Width: { t: 2, v: W }, Height: { t: 2, v: H }, Length: { t: 2, v: L },
      Offset: { t: 11, v: min },
      PaletteMax: { t: 3, v: palette.size },
      Palette: { t: 10, v: pal },
      BlockData: { t: 7, v: Buffer.from(daten) },
      BlockEntities: { t: 9, v: { t: 10, items: [] } },
      Metadata: { t: 10, v: { WEOffsetX: { t: 3, v: min[0] }, WEOffsetY: { t: 3, v: min[1] }, WEOffsetZ: { t: 3, v: min[2] } } },
    };
    fs.writeFileSync(datei, zlib.gzipSync(nbtSchreiben('Schematic', root)));
    return { W, H, L, bloecke: this.bloecke.size, palette: palette.size };
  }
}

// ---------- NBT ----------
function nbtSchreiben(name, comp) {
  const teile = [];
  const u8 = (n) => teile.push(Buffer.from([n & 0xff]));
  const i16 = (n) => { const b = Buffer.alloc(2); b.writeInt16BE(n); teile.push(b); };
  const i32 = (n) => { const b = Buffer.alloc(4); b.writeInt32BE(n); teile.push(b); };
  const str = (s) => { const b = Buffer.from(s, 'utf8'); i16(b.length); teile.push(b); };
  const wert = (t, v) => {
    if (t === 1) u8(v); else if (t === 2) i16(v); else if (t === 3) i32(v);
    else if (t === 7) { i32(v.length); teile.push(v); }
    else if (t === 8) str(v);
    else if (t === 9) { u8(v.t); i32(v.items.length); for (const it of v.items) wert(v.t, it); }
    else if (t === 10) { for (const [k, e] of Object.entries(v)) { u8(e.t); str(k); wert(e.t, e.v); } u8(0); }
    else if (t === 11) { i32(v.length); for (const n of v) i32(n); }
    else throw new Error('NBT-Typ fehlt: ' + t);
  };
  u8(10); str(name); wert(10, comp);
  return Buffer.concat(teile);
}

function nbtLesen(buf) {
  let p = 0;
  const lese = (t) => {
    switch (t) {
      case 1: return buf.readInt8(p++);
      case 2: { const v = buf.readInt16BE(p); p += 2; return v; }
      case 3: { const v = buf.readInt32BE(p); p += 4; return v; }
      case 4: { const v = buf.readBigInt64BE(p); p += 8; return v; }
      case 5: { const v = buf.readFloatBE(p); p += 4; return v; }
      case 6: { const v = buf.readDoubleBE(p); p += 8; return v; }
      case 7: { const n = lese(3); const v = buf.subarray(p, p + n); p += n; return v; }
      case 8: { const n = buf.readUInt16BE(p); p += 2; const v = buf.toString('utf8', p, p + n); p += n; return v; }
      case 9: { const et = buf[p++]; const n = lese(3); return Array.from({ length: n }, () => lese(et)); }
      case 10: { const o = {}; for (;;) { const tt = buf[p++]; if (tt === 0) return o; const k = lese(8); o[k] = lese(tt); } }
      case 11: { const n = lese(3); return Array.from({ length: n }, () => lese(3)); }
      case 12: { const n = lese(3); return Array.from({ length: n }, () => lese(4)); }
    }
    throw new Error('NBT-Typ unbekannt ' + t);
  };
  p++; lese(8); return lese(10);
}

export function ladeSchem(datei) {
  const s = nbtLesen(zlib.gunzipSync(fs.readFileSync(datei)));
  const W = s.Width, H = s.Height, L = s.Length;
  const namen = []; for (const [n, i] of Object.entries(s.Palette)) namen[i] = n;
  const ids = []; let i = 0; const d = s.BlockData;
  while (i < d.length) { let v = 0, sh = 0, b; do { b = d[i++]; v |= (b & 0x7f) << sh; sh += 7; } while (b & 0x80); ids.push(v); }
  const at = (x, y, z) => namen[ids[(y * L + z) * W + x]];
  return { W, H, L, namen, ids, at, roh: s };
}

// ---------- Konsolenbefehle (Bauen direkt ueber die Aternos-Konsole) ----------
// Wandelt eine .schem in fill-Befehle um, die in der Welt des Spielers ausgefuehrt werden.
// Ursprung (Ecke vorne links unten des Baus) landet auf ox,oy,oz. Reihenfolge: Luft, feste Bloecke, angehaengte Bloecke.
const ANGEHAENGT = /door|ladder|lantern|torch|carpet|_bed|poppy|dandelion|tulip|orchid|allium|bluet|daisy|cornflower|lily|sapling|trapdoor|button|lever|sign|banner|rail|pressure_plate|flower_pot|potted|vine|bell|campfire|snow\b|grass_path/;
export function konsolenBefehle(datei, ox, oy, oz, spieler = 'Larscraft17') {
  const s = ladeSchem(datei);
  const runden = [[], [], []];
  // je Schicht gierig zu Rechtecken zusammenfassen (weniger Befehle)
  for (let y = 0; y < s.H; y++) {
    const fertig = new Uint8Array(s.W * s.L);
    for (let z = 0; z < s.L; z++) for (let x = 0; x < s.W; x++) {
      if (fertig[z * s.W + x]) continue;
      const n = s.at(x, y, z);
      let ex = x; while (ex + 1 < s.W && !fertig[z * s.W + ex + 1] && s.at(ex + 1, y, z) === n) ex++;
      let ez = z;
      outer: while (ez + 1 < s.L) {
        for (let xx = x; xx <= ex; xx++) if (fertig[(ez + 1) * s.W + xx] || s.at(xx, y, ez + 1) !== n) break outer;
        ez++;
      }
      for (let zz = z; zz <= ez; zz++) for (let xx = x; xx <= ex; xx++) fertig[zz * s.W + xx] = 1;
      // Luft nur oberhalb der untersten Schicht, damit Gelaende darunter bleibt
      const stufe = n === 'minecraft:air' ? (y === 0 ? -1 : 0) : ANGEHAENGT.test(n) ? 2 : 1;
      if (stufe >= 0) runden[stufe].push([ox + x, oy + y, oz + z, ox + ex, oy + y, oz + ez, n.replace('minecraft:', '')]);
    }
  }
  return runden.flat().map(([a, b, c, d, e, f, n]) => `execute at ${spieler} run fill ${a} ${b} ${c} ${d} ${e} ${f} ${n}`);
}

// ---------- Vorschau (PNG) ----------
const FARBEN = [
  [/glass/, [170, 210, 230]], [/water/, [60, 90, 200]], [/lava|campfire/, [230, 110, 30]],
  [/lantern|glowstone|sea_lantern|torch/, [255, 220, 120]],
  [/leaves|grass_block|fern|vine/, [70, 130, 50]], [/flower|poppy|dandelion|tulip|rose/, [220, 70, 90]],
  [/spruce/, [100, 75, 45]], [/dark_oak/, [65, 45, 25]], [/birch/, [215, 200, 140]], [/jungle/, [160, 115, 80]],
  [/acacia/, [175, 95, 55]], [/oak/, [165, 135, 85]], [/stripped/, [175, 140, 90]],
  [/mossy/, [100, 120, 90]], [/cobble/, [120, 120, 120]], [/andesite/, [135, 135, 135]], [/diorite|quartz|white/, [230, 230, 225]],
  [/granite/, [150, 105, 85]], [/stone_brick|stone/, [125, 125, 125]], [/brick/, [150, 80, 65]],
  [/sandstone|sand/, [220, 205, 155]], [/gravel/, [130, 125, 120]], [/path|dirt|podzol/, [130, 95, 60]],
  [/black/, [30, 30, 35]], [/gray/, [90, 90, 95]], [/light_gray/, [160, 160, 160]], [/red/, [160, 45, 40]],
  [/orange|terracotta/, [190, 110, 60]], [/yellow/, [230, 200, 60]], [/green|lime/, [90, 150, 50]],
  [/blue|cyan/, [60, 100, 170]], [/purple|magenta|pink/, [160, 80, 160]], [/brown/, [110, 75, 45]],
];
function farbe(name) {
  if (!name || name === 'minecraft:air') return null;
  const n = name.replace('minecraft:', '');
  for (const [re, c] of FARBEN) if (re.test(n)) return c;
  return [150, 140, 130];
}
function schattieren(c, f) { return c.map((v) => Math.max(0, Math.min(255, Math.round(v * f)))); }

function vorschau(datei, ausgabe) {
  const s = ladeSchem(datei);
  const Z = Math.max(4, Math.floor(160 / Math.max(s.W, s.L, s.H))); // Pixel pro Block
  // Ansichten: Draufsicht (x,z), Vorderansicht von -z (x,y), Seitenansicht von -x (z,y)
  const ansichten = [
    { w: s.W, h: s.L, px: (a, b) => { for (let y = s.H - 1; y >= 0; y--) { const c = farbe(s.at(a, y, b)); if (c) return schattieren(c, 0.6 + 0.4 * y / s.H); } } },
    { w: s.W, h: s.H, px: (a, b) => { const y = s.H - 1 - b; for (let z = 0; z < s.L; z++) { const c = farbe(s.at(a, y, z)); if (c) return schattieren(c, 1 - 0.5 * z / s.L); } } },
    { w: s.L, h: s.H, px: (a, b) => { const y = s.H - 1 - b; for (let x = 0; x < s.W; x++) { const c = farbe(s.at(x, y, a)); if (c) return schattieren(c, 1 - 0.5 * x / s.W); } } },
  ];
  const GAP = 12;
  const breite = ansichten.reduce((s2, v) => s2 + v.w * Z + GAP, GAP);
  const hoehe = Math.max(...ansichten.map((v) => v.h * Z)) + 2 * GAP;
  const pix = Buffer.alloc(breite * hoehe * 3, 245);
  let ox = GAP;
  for (const v of ansichten) {
    for (let a = 0; a < v.w; a++) for (let b = 0; b < v.h; b++) {
      const c = v.px(a, b) || [210, 225, 240];
      for (let dx = 0; dx < Z; dx++) for (let dy = 0; dy < Z; dy++) {
        const rand = dx === 0 || dy === 0;
        const i = ((GAP + b * Z + dy) * breite + ox + a * Z + dx) * 3;
        const cc = rand ? schattieren(c, 0.88) : c;
        pix[i] = cc[0]; pix[i + 1] = cc[1]; pix[i + 2] = cc[2];
      }
    }
    ox += v.w * Z + GAP;
  }
  fs.writeFileSync(ausgabe, png(breite, hoehe, pix));
  return ausgabe;
}

function png(w, h, rgb) {
  const roh = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { roh[y * (w * 3 + 1)] = 0; rgb.copy(roh, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const chunk = (typ, daten) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(daten.length);
    const td = Buffer.concat([Buffer.from(typ), daten]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(roh)), chunk('IEND', Buffer.alloc(0))]);
}
function crc32(b) { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c; }

function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- Kommandozeile ----------
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('schem.mjs')) {
  const [, , cmd, datei, aus] = process.argv;
  if (cmd === '--pruefen' && datei) {
    const s = ladeSchem(datei);
    const zahl = new Map(); for (const id of s.ids) zahl.set(s.namen[id], (zahl.get(s.namen[id]) || 0) + 1);
    console.log(`Groesse ${s.W} x ${s.H} x ${s.L} (B x H x L), DataVersion ${s.roh.DataVersion}, ${s.ids.length - (zahl.get('minecraft:air') || 0)} Bloecke`);
    for (const [n, c] of [...zahl].sort((a, b) => b[1] - a[1])) if (n !== 'minecraft:air') console.log(String(c).padStart(6), n);
  } else if (cmd === '--vorschau' && datei) {
    console.log(vorschau(datei, aus || datei.replace(/\.schem$/, '-vorschau.png')));
  } else if (cmd === '--befehle' && datei) {
    const [ox, oy, oz] = process.argv.slice(4, 7).map(Number);
    const liste = konsolenBefehle(datei, ox, oy, oz, process.argv[7]);
    const ziel = datei.replace(/\.schem$/, '-befehle.json');
    fs.writeFileSync(ziel, JSON.stringify(liste));
    console.log(liste.length + ' Befehle -> ' + ziel);
  } else if (cmd) {
    console.log('Nutzung: node tools/schem.mjs --pruefen|--vorschau datei.schem');
  }
}
