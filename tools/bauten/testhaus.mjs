// Testhaus: Fachwerkhaus 9 x 7, Obergeschoss vorkragend, Satteldach, Kamin, Blumen, Laterne.
// Vorderseite = Norden (-z). Einfuegen: vor die Stelle stellen, an der die Haus-Ecke vorne links hin soll.
import { Bau } from '../schem.mjs';
import path from 'node:path';

const b = new Bau();
const FUNDAMENT = [['cobblestone', 5], ['mossy_cobblestone', 2], ['andesite', 2], ['stone', 1]];
const EG_WAND = [['stone_bricks', 5], ['cobblestone', 2], ['andesite', 2], ['mossy_stone_bricks', 1]];
const OG_WAND = [['white_terracotta', 6], ['smooth_sandstone', 1], ['birch_planks', 2]];
const BODEN = [['spruce_planks', 3], ['oak_planks', 1]];
const POST = 'spruce_log';

// Fundament + Innenboden
b.fill(-1, 0, -1, 9, 0, 7, FUNDAMENT);
b.fill(1, 0, 1, 7, 0, 5, BODEN);

// Erdgeschoss y 1..4
b.waende(0, 1, 0, 8, 4, 6, EG_WAND);
for (const x of [0, 4, 8]) for (const z of [0, 6]) b.fill(x, 1, z, x, 4, z, POST);
for (const z of [0, 6]) { b.fill(0, 1, z, 0, 4, z, POST); b.fill(8, 1, z, 8, 4, z, POST); }
// Fenster EG vorne/hinten/Seiten
for (const x of [2, 6]) for (const z of [0, 6]) b.fill(x, 2, z, x, 3, z, 'glass_pane');
for (const x of [0, 8]) b.fill(x, 2, 3, x, 3, 3, 'glass_pane');
// Tuer
b.set(4, 1, 0, 'spruce_door[facing=north,half=lower,hinge=left]');
b.set(4, 2, 0, 'spruce_door[facing=north,half=upper,hinge=left]');
b.set(4, 3, 0, 'spruce_log'); b.set(4, 4, 0, 'spruce_log');

// Balkenlage y 5 (liegende Staemme) + Decke/OG-Boden
b.fill(0, 5, -1, 8, 5, 7, BODEN);
b.fill(0, 5, -1, 8, 5, -1, 'spruce_log[axis=x]'); b.fill(0, 5, 7, 8, 5, 7, 'spruce_log[axis=x]');
b.fill(0, 5, -1, 0, 5, 7, 'spruce_log[axis=z]'); b.fill(8, 5, -1, 8, 5, 7, 'spruce_log[axis=z]');
// Unterfuetterung des Vorsprungs
for (let x = 1; x <= 7; x++) {
  b.set(x, 4, -1, 'spruce_stairs[facing=south,half=top]');
  b.set(x, 4, 7, 'spruce_stairs[facing=north,half=top]');
}

// Obergeschoss y 6..8, vorkragend z -1..7
b.waende(0, 6, -1, 8, 8, 7, OG_WAND);
for (const x of [0, 4, 8]) for (const z of [-1, 7]) b.fill(x, 6, z, x, 8, z, POST);
for (const z of [-1, 3, 7]) { b.fill(0, 6, z, 0, 8, z, POST); b.fill(8, 6, z, 8, 8, z, POST); }
// Andreaskreuz-Andeutung mit Treppen neben den Fenstern weglassen: Fenster OG
for (const x of [2, 6]) for (const z of [-1, 7]) b.fill(x, 6, z, x, 7, z, 'glass_pane');
for (const x of [0, 8]) for (const z of [1, 5]) b.fill(x, 6, z, x, 7, z, 'glass_pane');
// Fensterbaenke OG vorne
for (const x of [2, 6]) b.set(x, 6, -2, 'spruce_trapdoor[facing=north,half=top,open=true]');

// Dach: Satteldach, First entlang x, Ueberstand 1
const DACH = 'dark_oak_stairs', GIEBEL = 'spruce_planks';
for (let i = 0; i <= 4; i++) {
  const y = 9 + i, zl = -2 + i, zr = 8 - i;
  for (let x = -1; x <= 9; x++) {
    b.set(x, y, zl, `${DACH}[facing=south,half=bottom]`);
    b.set(x, y, zr, `${DACH}[facing=north,half=bottom]`);
    if (i > 0) { // Dachunterseite innen fuellen
      b.set(x, y - 1, zl, 'dark_oak_planks'); b.set(x, y - 1, zr, 'dark_oak_planks');
    }
  }
  // Giebelwaende
  for (const x of [0, 8]) b.fill(x, y, zl + 1, x, y, zr - 1, GIEBEL);
  // Dachkante unterfuettern an den Giebeln
  for (const x of [-1, 9]) { b.set(x, y - 1, zl, i === 0 ? null : `${DACH}[facing=north,half=top]`); b.set(x, y - 1, zr, i === 0 ? null : `${DACH}[facing=south,half=top]`); }
}
for (let x = -1; x <= 9; x++) b.set(x, 14, 3, 'dark_oak_slab[type=bottom]');
// Giebelfenster
for (const x of [0, 8]) b.set(x, 11, 3, 'glass_pane');
// Kamin
b.fill(7, 9, 5, 7, 15, 5, [['cobblestone', 3], ['mossy_cobblestone', 1]]);
b.set(7, 16, 5, 'campfire[lit=true]');
b.fill(6, 5, 5, 6, 5, 5, 'cobblestone');

// Vorgarten: Bueste, Weg, Laterne, Faesser
for (const x of [1, 2, 3, 5, 6, 7]) b.set(x, 1, -1, x % 2 ? 'oak_leaves[persistent=true]' : 'spruce_leaves[persistent=true]');
b.set(1, 2, -1, 'poppy'); b.set(7, 2, -1, 'dandelion');
b.set(4, 3, -1, 'lantern[hanging=true]');
for (let z = -4; z <= -2; z++) for (let x = 3; x <= 5; x++) b.set(x, 0, z, x === 4 ? 'grass_path' : ['grass_path', 'gravel', 'coarse_dirt'][(x + z + 9) % 3]);
b.set(-1, 1, -1, 'barrel[facing=up]'); b.set(-1, 2, -1, 'barrel[facing=up]'); b.set(9, 1, -1, 'composter');

// Innen: Licht, Moebel
b.set(4, 4, 3, 'lantern[hanging=true]');
b.set(1, 1, 5, 'crafting_table'); b.set(2, 1, 5, 'furnace[facing=north]'); b.set(3, 1, 5, 'barrel[facing=north]');
b.set(7, 1, 1, 'spruce_stairs[facing=east]'); b.set(7, 1, 2, 'oak_fence'); b.set(7, 2, 2, 'white_carpet');
b.set(4, 8, 3, 'lantern[hanging=true]');
// Treppe nach oben (Leiter an der Rueckwand innen)
b.fill(5, 1, 5, 5, 5, 5, 'ladder[facing=north]');
b.set(5, 5, 5, 'air'); b.set(5, 5, 5, 'ladder[facing=north]');
b.set(2, 6, 5, 'red_bed[facing=south,part=foot]'); b.set(2, 6, 6, 'red_bed[facing=south,part=head]');
b.set(1, 6, 0, 'chest[facing=south]');

const ziel = path.resolve('bauten-out', 'testhaus.schem');
import fs from 'node:fs'; fs.mkdirSync(path.dirname(ziel), { recursive: true });
console.log(b.speichern(ziel), ziel);
