// Sproutbound Seasons — a make.fun best gardening game entry (Node 22,
// standard library only). The game is plain static files under game/
// (index.html, style.css and its ES modules, no library and no network
// request), and this program hands it in: it copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: only text_max_bytes shapes the dossier bytes; the
// others refuse an entry the scorer would refuse anyway, so a local run
// names the problem before submission instead of after it.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: ' + err.message);
  for (const line of quickRefusals(out)) console.error('  ' + line);
  process.exitCode = 1;
}

/** The refusals a maker can fix fastest, spelled out beside the library's. */
function quickRefusals(dir: string): string[] {
  const found: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  try {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > 4) {
      found.push('screenshots/ holds ' + shots.length + ' images (needs 3 or 4)');
    }
    for (const name of shots) {
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > 262144) found.push('screenshots/' + name + ' is ' + bytes + ' bytes (max 262144)');
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push('screenshots/' + name + ': a name is letters, digits and . _ -');
      }
    }
  } catch {
    found.push('screenshots/ cannot be read');
  }
  const gameDir = join(dir, 'game');
  try {
    let entries = 0;
    let bytes = 0;
    const stack = [gameDir];
    while (stack.length > 0) {
      const current = stack.pop() as string;
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        entries += 1;
        const path = join(current, entry.name);
        if (entry.isDirectory()) stack.push(path);
        else if (entry.isFile()) bytes += lstatSync(path).size;
        else found.push('game/ holds a link or special file: ' + path);
      }
    }
    if (entries > 993) found.push('game/ has ' + entries + ' files and directories (max 993)');
    if (bytes > 50331648) found.push('game/ comes to ' + bytes + ' bytes (max 50331648)');
    if (!existsSync(join(gameDir, 'index.html'))) found.push('game/index.html is missing');
  } catch {
    found.push('game/ cannot be read');
  }
  return found;
}
