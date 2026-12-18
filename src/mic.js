// Mikrofon-Pegel: Wenn Larsen ins Mikro spricht, bewegt sich die Figur im Overlay.
// Liest das Mikro mit ffmpeg (DirectShow, geteilter Zugriff – LIVE Studio hoert weiter mit)
// und meldet nur "spricht / spricht nicht" und die Mund-Oeffnung, keine Aufnahme wird gespeichert.
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

function findFfmpeg() {
  const base = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Packages');
  try {
    for (const d of fs.readdirSync(base).filter((n) => n.startsWith('Gyan.FFmpeg'))) {
      for (const v of fs.readdirSync(path.join(base, d)).filter((n) => n.startsWith('ffmpeg-')).sort().reverse()) {
        const exe = path.join(base, d, v, 'bin', 'ffmpeg.exe');
        if (fs.existsSync(exe)) return exe;
      }
    }
  } catch {}
  return 'ffmpeg';
}

export class Mic {
  constructor({ device, threshold = -40, onLevel, log = console.log }) {
    this.device = device; this.threshold = threshold; this.onLevel = onLevel; this.log = log;
    this.talking = false; this.lastLoud = 0; this.lastSent = 0;
    if (device) this.start();
  }

  start() {
    const SR = 16000, CHUNK = SR / 20; // 50 ms
    this.proc = spawn(findFfmpeg(), ['-hide_banner', '-loglevel', 'error', '-f', 'dshow', '-audio_buffer_size', '50',
      '-i', `audio=${this.device}`, '-ac', '1', '-ar', String(SR), '-f', 's16le', '-'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let buf = Buffer.alloc(0);
    this.proc.stdout.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      while (buf.length >= CHUNK * 2) {
        let sum = 0;
        for (let i = 0; i < CHUNK; i++) { const v = buf.readInt16LE(i * 2) / 32768; sum += v * v; }
        buf = buf.subarray(CHUNK * 2);
        this.level(20 * Math.log10(Math.sqrt(sum / CHUNK) + 1e-9));
      }
    });
    this.proc.stderr.on('data', (d) => this.log('[Mikro] ' + String(d).trim().slice(0, 160)));
    this.proc.on('exit', (c) => { this.log(`[Mikro] beendet (${c}) – neuer Versuch in 10 s`); this.proc = null; setTimeout(() => this.start(), 10_000); });
    process.on('exit', () => { try { this.proc?.kill(); } catch {} });
    this.log(`[Mikro] hoert auf "${this.device}"`);
  }

  level(db) {
    const now = Date.now();
    if (db > this.threshold) this.lastLoud = now;
    const talking = now - this.lastLoud < 350; // kurze Pausen zwischen Woertern ueberbruecken
    // Mund-Oeffnung 0..1 aus dem Pegel (15 dB ueber der Schwelle = ganz offen)
    const open = talking ? Math.max(0, Math.min(1, (db - this.threshold) / 15)) : 0;
    if (talking !== this.talking || (talking && now - this.lastSent > 90)) {
      this.talking = talking; this.lastSent = now;
      this.onLevel?.({ talking, open: Math.round(open * 100) / 100 });
    }
  }
}
