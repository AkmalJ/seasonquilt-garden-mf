// SEASONQUILT hand-in program (Node 22, standard library only).
//
// What it does, in order:
//   1. works out where the output goes — MAKEFUN_OUTPUT_DIR when set,
//      otherwise /output as the grader provides it;
//   2. copies this repository's game/ and screenshots/ folders across;
//   3. asks the vendored make.fun library to summarise those exact files
//      into dossier.json, the document the judge reads.
//
// The output directory itself is never removed: on the grader it is a
// mount point and deleting it fails. Stale contents inside it are cleared
// file by file instead, so a second run writes byte-identical results.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the gate's own limits so a local run refuses anything the
// scorer would refuse: dossier text budget, at most 4 screenshots of at
// most 256 KiB each, and the game tree's file, byte and path ceilings.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function emptyDirectory(dir: string): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

mkdirSync(outputDir, { recursive: true });
emptyDirectory(outputDir);

cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`seasonquilt: wrote dossier.json (${dossier.length} bytes) plus game/ and screenshots/ to ${outputDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`seasonquilt: the dossier library refused this entry: ${err.message}`);
    console.error('seasonquilt: fix the named file or cap, then run this program again before submitting.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
