import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const destination = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(destination, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  cpSync(join(import.meta.dirname, folder), join(destination, folder), { recursive: true });
}
const competitionLimits = {
  game_max_bytes: 48 * 1024 ** 2,
  game_max_files: 993,
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 }
};
const dossier = buildDossier(destination, competitionLimits);
writeFileSync(join(destination, 'dossier.json'), dossier);
