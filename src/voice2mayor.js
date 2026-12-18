// Larsen spricht ins Mikro -> Windows-Spracherkennung (Deutsch) -> der Buergermeister spricht es mit seiner Stimme nach.
// Laeuft als versteckter PowerShell-Prozess mit System.Speech; liefert erkannte Saetze als Zeilen auf stdout.
// Hinweis: In LIVE Studio das echte Mikro stumm schalten, sonst hoeren die Zuschauer beide Stimmen.
import { spawn } from 'child_process';

const SCRIPT = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Speech
$culture = New-Object System.Globalization.CultureInfo('de-DE')
$r = New-Object System.Speech.Recognition.SpeechRecognitionEngine($culture)
$r.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
if ($env:MC_WAV) { $r.SetInputToWaveFile($env:MC_WAV) } else { $r.SetInputToDefaultAudioDevice() }
$r.EndSilenceTimeout = [TimeSpan]::FromMilliseconds(500)
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
while ($true) {
  $res = $r.Recognize()
  if ($res -eq $null) { if ($env:MC_WAV) { break } else { continue } }
  if ($res.Confidence -ge [double]$env:MC_MINCONF -and $res.Text.Length -gt 1) { [Console]::WriteLine('SAY ' + $res.Text) }
  else { [Console]::WriteLine('SKIP ' + [math]::Round($res.Confidence, 2) + ' ' + $res.Text) }
}
`;

export class VoiceToMayor {
  /** onText(text) wird fuer jeden erkannten Satz aufgerufen. */
  constructor({ minConfidence = 0.35, onText, log = console.log, wavFile } = {}) {
    this.onText = onText; this.log = log; this.minConfidence = minConfidence; this.wavFile = wavFile;
    this.start();
  }

  start() {
    const encoded = Buffer.from(SCRIPT, 'utf16le').toString('base64');
    this.proc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], {
      env: { ...process.env, MC_MINCONF: String(this.minConfidence), ...(this.wavFile ? { MC_WAV: this.wavFile } : {}) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let rest = '';
    this.proc.stdout.on('data', (d) => {
      rest += d.toString('utf8');
      const lines = rest.split(/\r?\n/); rest = lines.pop();
      for (const l of lines) {
        if (l.startsWith('SAY ')) { this.log('[Stimme-Mikro] ' + l.slice(4)); this.onText?.(l.slice(4)); }
        else if (l.startsWith('SKIP ')) this.log('[Stimme-Mikro] unsicher, nicht gesprochen: ' + l.slice(5));
      }
    });
    this.proc.stderr.on('data', (d) => this.log('[Stimme-Mikro] Fehler: ' + String(d).trim().slice(0, 200)));
    this.proc.on('exit', (c) => {
      this.log(`[Stimme-Mikro] beendet (${c})`);
      if (!this.wavFile && !this.stopped) setTimeout(() => this.start(), 10_000);
    });
    process.on('exit', () => { try { this.proc?.kill(); } catch {} });
  }

  stop() { this.stopped = true; try { this.proc?.kill(); } catch {} }
}
