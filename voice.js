// CLI озвучки: node voice.js "<серия>" ["<том>"]
// Без тома — озвучиваются все тома серии по порядку.
import fs from 'node:fs/promises';
import path from 'node:path';
import { runVoiceover, DEFAULT_VOICE } from './voiceover.mjs';

const ROOT = path.resolve('./downloads');
const [series, volume] = process.argv.slice(2);

if (!series) {
  console.log('Использование: node voice.js "<серия>" ["<том>"]');
  process.exit(1);
}

let cancelled = false;
process.on('SIGTERM', () => { cancelled = true; });
process.on('SIGINT', () => { cancelled = true; });

function volumeNum(name) {
  const m = name.match(/том\s+(\d+)/i);
  return m ? parseInt(m[1], 10) : 0;
}

const voice = process.env.VOICE || DEFAULT_VOICE;

try {
  let volumes;
  if (volume) {
    volumes = [volume];
  } else {
    const subs = await fs.readdir(path.join(ROOT, series), { withFileTypes: true });
    volumes = subs.filter((s) => s.isDirectory()).map((s) => s.name)
      .sort((a, b) => volumeNum(a) - volumeNum(b));
  }
  for (const v of volumes) {
    if (cancelled) break;
    await runVoiceover({
      root: ROOT, series, volume: v, voice,
      log: console.log,
      isCancelled: () => cancelled,
    });
  }
  process.exit(cancelled ? 1 : 0);
} catch (e) {
  console.error(`[ошибка] ${e.message}`);
  process.exit(1);
}
