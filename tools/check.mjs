#!/usr/bin/env node
// Zero-dependency Node 22 self-check for the kart racer entry.
// Intended to live at tools/check.mjs and be run from the repo root:
//   node tools/check.mjs
// Optional:
//   KIT_DIR=/path/to/best-kart-racer-game-...-kit node tools/check.mjs

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

const ROOT = process.cwd();
const GAME_DIR = join(ROOT, 'game');
const SHOTS_DIR = join(ROOT, 'screenshots');
const MAIN_TS = join(ROOT, 'main.ts');
const VENDOR_LIB = join(ROOT, 'vendor', 'makefun-game.ts');

// Limits from RULES.txt / starter/main.ts
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648, // 48 MiB
  game_path_max_bytes: 1000,
};
const INDEX_MAX_BYTES = 1024 * 1024; // 1 MiB
const DOSSIER_MAX_BYTES = 1572864; // 1.5 MiB (gate limit)
const OUTPUT_MAX_ENTRIES = 1000;
const OUTPUT_MAX_BYTES = 64 * 1024 * 1024; // 64 MiB
const SHOT_MIN_COUNT = 3;
const SHOT_MAX_COUNT = 4;
const SHOT_MAX_BYTES = 262144; // 256 KiB
const SHOT_MAX_LONG = 1280;
const SHOT_MIN_SHORT = 480;
const SHOT_NAME_RE = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);
const CLASSIC_MIME_TYPES = new Set([
  '',
  'application/ecmascript',
  'application/javascript',
  'application/x-ecmascript',
  'application/x-javascript',
  'text/ecmascript',
  'text/javascript',
  'text/javascript1.0',
  'text/javascript1.1',
  'text/javascript1.2',
  'text/javascript1.3',
  'text/javascript1.4',
  'text/javascript1.5',
  'text/jscript',
  'text/livescript',
  'text/x-ecmascript',
  'text/x-javascript',
]);

const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const sha256Short = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 12);

let failed = 0;
function pass(label, detail = '') {
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}
function fail(label, detail = '') {
  failed++;
  console.error(`FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
}
function skip(label, detail = '') {
  console.log(`SKIP  ${label}${detail ? ` — ${detail}` : ''}`);
}

function isClassicScriptType(type) {
  const essence = (type ?? '').trim().toLowerCase().split(';')[0].trim();
  return CLASSIC_MIME_TYPES.has(essence);
}

function walkTree(baseDir) {
  const files = [];
  const dirs = [];
  const specials = [];
  let totalBytes = 0;
  let count = 0;
  const stack = [''];

  while (stack.length > 0) {
    const rel = stack.pop();
    const absDir = rel === '' ? baseDir : join(baseDir, rel);
    for (const entry of readdirSync(absDir, { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      const absPath = join(baseDir, path);
      const st = lstatSync(absPath);
      count++;
      if (st.isDirectory()) {
        dirs.push(path);
        stack.push(path);
      } else if (st.isFile()) {
        totalBytes += st.size;
        files.push({ path, bytes: st.size, absPath });
      } else {
        specials.push(path);
      }
    }
  }
  files.sort((a, b) => byCodeUnit(a.path, b.path));
  dirs.sort(byCodeUnit);
  return { files, dirs, specials, count, totalBytes };
}

function parsePngDimensions(buf) {
  if (buf.length < 24) return null;
  if (!buf.subarray(0, 8).equals(PNG_MAGIC)) return null;
  if (buf.toString('ascii', 12, 16) !== 'IHDR') return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width === 0 || height === 0) return null;
  return { format: 'PNG', width, height };
}

function parseJpegDimensions(buf) {
  if (buf.length < 4) return null;
  if (!buf.subarray(0, 3).equals(JPEG_MAGIC)) return null;
  let offset = 2;
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff) {
      offset++;
      continue;
    }
    while (offset < buf.length && buf[offset] === 0xff) offset++;
    if (offset >= buf.length) return null;
    const marker = buf[offset++];
    // Standalone markers without length
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      continue;
    }
    if (offset + 2 > buf.length) return null;
    const segLen = buf.readUInt16BE(offset);
    if (segLen < 2 || offset + segLen > buf.length) return null;
    // Start Of Frame markers (excluding DHT 0xC4, JPG 0xC8, DAC 0xCC)
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof) {
      if (segLen < 7) return null;
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      if (width === 0 || height === 0) return null;
      return { format: 'JPEG', width, height };
    }
    offset += segLen;
  }
  return null;
}

function parseImageDimensions(buf) {
  return parsePngDimensions(buf) ?? parseJpegDimensions(buf);
}

// ------------------------------------------------------------ 0. load vendor lib

let kit = null;
if (!existsSync(VENDOR_LIB)) {
  fail('vendor/makefun-game.ts', `missing at ${VENDOR_LIB}`);
} else {
  try {
    kit = await import(pathToFileURL(VENDOR_LIB).href);
    pass('vendor/makefun-game.ts loaded');
  } catch (err) {
    fail('vendor/makefun-game.ts loaded', err.message);
  }
}

// ------------------------------------------------------------ 1. optional KIT_DIR check

const kitDir = process.env.KIT_DIR;
if (!kitDir) {
  skip('vendor matches KIT_DIR', 'set KIT_DIR to compare vendor/makefun-game.ts byte for byte');
} else {
  const candidates = [
    join(kitDir, 'starter', 'vendor', 'makefun-game.ts'),
    join(kitDir, 'vendor', 'makefun-game.ts'),
  ];
  const kitVendor = candidates.find((p) => existsSync(p));
  if (!kitVendor) {
    fail('vendor matches KIT_DIR', `could not find makefun-game.ts under ${kitDir}`);
  } else if (!existsSync(VENDOR_LIB)) {
    fail('vendor matches KIT_DIR', 'local vendor/makefun-game.ts missing');
  } else {
    const localBytes = readFileSync(VENDOR_LIB);
    const kitBytes = readFileSync(kitVendor);
    if (Buffer.compare(localBytes, kitBytes) === 0) {
      pass('vendor matches KIT_DIR', `${localBytes.length} bytes, sha256:${sha256Short(localBytes)}`);
    } else {
      fail(
        'vendor matches KIT_DIR',
        `mismatch: local=${localBytes.length}B (${sha256Short(localBytes)}) vs kit=${kitBytes.length}B (${sha256Short(kitBytes)})`,
      );
    }
  }
}

// ------------------------------------------------------------ 2. game/ files & caps

let gameTree = null;
if (!existsSync(GAME_DIR) || !lstatSync(GAME_DIR).isDirectory()) {
  fail('game_files', 'game/ directory is missing or not a directory');
} else {
  gameTree = walkTree(GAME_DIR);
  const errors = [];

  if (gameTree.specials.length > 0) {
    errors.push(`symlinks/special files found: ${gameTree.specials.slice(0, 5).join(', ')}`);
  }
  if (gameTree.count > CAPS.game_max_files) {
    errors.push(`${gameTree.count} entries exceeds ${CAPS.game_max_files}`);
  }
  if (gameTree.totalBytes > CAPS.game_max_bytes) {
    errors.push(`${gameTree.totalBytes} bytes exceeds ${CAPS.game_max_bytes}`);
  }
  for (const f of [...gameTree.files, ...gameTree.dirs.map((p) => ({ path: p }))]) {
    const b = Buffer.byteLength(f.path, 'utf8');
    if (b > CAPS.game_path_max_bytes) {
      errors.push(`path too long (${b}B > ${CAPS.game_path_max_bytes}B): game/${f.path}`);
    }
  }
  const indexEntry = gameTree.files.find((f) => f.path === 'index.html');
  if (!indexEntry) {
    errors.push('game/index.html is missing or not a regular file');
  } else if (indexEntry.bytes > INDEX_MAX_BYTES) {
    errors.push(`game/index.html is ${indexEntry.bytes} bytes (max ${INDEX_MAX_BYTES})`);
  }

  if (errors.length === 0) {
    pass('game_files', `${gameTree.count} entries, ${gameTree.totalBytes} bytes, index.html ${indexEntry.bytes} bytes`);
  } else {
    fail('game_files', errors.join('; '));
  }
}

// ------------------------------------------------------------ 3. static references (classic local JS only)

if (gameTree && kit) {
  const indexFile = gameTree.files.find((f) => f.path === 'index.html');
  if (indexFile) {
    const html = readFileSync(indexFile.absPath, 'utf8');
    const facts = kit.htmlFacts(html);
    const refErrors = [];
    const fileSet = new Set(gameTree.files.map((f) => f.path));

    if (facts.importMaps.length > 0) {
      refErrors.push(`found ${facts.importMaps.length} <script type="importmap"> block(s); classic local JS mode expects none`);
    }

    const checkLocalRef = (label, ref) => {
      if (ref.startsWith('data:')) return null;
      if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(ref) || ref.startsWith('//')) {
        refErrors.push(`${label} uses non-local URL: ${ref}`);
        return null;
      }
      if (ref.startsWith('/')) {
        refErrors.push(`${label} uses root-relative path (breaks double-click): ${ref}`);
        return null;
      }
      const resolved = kit.resolveGamePath(ref, 'index.html');
      if (resolved === null) {
        refErrors.push(`${label} climbs out of game/ or is invalid: ${ref}`);
        return null;
      }
      if (!fileSet.has(resolved)) {
        refErrors.push(`${label} missing regular file: game/${resolved} (from "${ref}")`);
        return null;
      }
      return resolved;
    };

    for (const script of facts.scripts) {
      if (script.type === 'module') {
        refErrors.push(`<script type="module"${script.src ? ` src="${script.src}"` : ''}> is not allowed (classic local JS only)`);
        if (script.src !== null) checkLocalRef('<script src>', script.src);
        continue;
      }
      if (!isClassicScriptType(script.type)) {
        // Non-JS script block (e.g. JSON data/shader text) — check src if present.
        if (script.src !== null) checkLocalRef('<script src>', script.src);
        continue;
      }
      if (script.src !== null) {
        const resolved = checkLocalRef('<script src>', script.src);
        if (resolved) {
          const code = readFileSync(join(GAME_DIR, resolved), 'utf8');
          try {
            new vm.Script(code, { filename: `game/${resolved}` });
          } catch (err) {
            refErrors.push(`classic JS syntax error in game/${resolved}: ${err.message}`);
          }
        }
      } else if (script.text.trim().length > 0) {
        try {
          new vm.Script(script.text, { filename: 'game/index.html<inline>' });
        } catch (err) {
          refErrors.push(`classic JS syntax error in inline <script>: ${err.message}`);
        }
      }
    }

    for (const link of facts.links) {
      if (link.rel === 'modulepreload') {
        refErrors.push(`<link rel="modulepreload" href="${link.href}"> is not allowed (classic local JS only)`);
      }
      checkLocalRef(`<link rel="${link.rel || ''}" href>`, link.href);
    }

    for (const res of facts.resources) {
      checkLocalRef(`<${res.tag} src>`, res.src);
    }

    if (refErrors.length === 0) {
      pass('references (classic local JS)', `${facts.scripts.length} script(s), ${facts.links.length} link(s), ${facts.resources.length} resource(s)`);
    } else {
      fail('references (classic local JS)', refErrors.join('; '));
    }
  }
}

// ------------------------------------------------------------ 4. screenshots/ (JPEG/PNG dimensions & size)

if (!existsSync(SHOTS_DIR) || !lstatSync(SHOTS_DIR).isDirectory()) {
  fail('screenshots', 'screenshots/ directory is missing or not a directory');
} else {
  const shotErrors = [];
  const entries = readdirSync(SHOTS_DIR, { withFileTypes: true }).filter((e) => !e.name.startsWith('.'));
  const names = [];
  for (const e of entries) {
    if (!e.isFile()) {
      shotErrors.push(`screenshots/${e.name} is not a regular file`);
      continue;
    }
    names.push(e.name);
  }
  names.sort(byCodeUnit);

  if (names.length < SHOT_MIN_COUNT || names.length > SHOT_MAX_COUNT) {
    shotErrors.push(`expected ${SHOT_MIN_COUNT}–${SHOT_MAX_COUNT} screenshots, found ${names.length}`);
  }

  const summaries = [];
  for (const name of names) {
    if (!SHOT_NAME_RE.test(name)) {
      shotErrors.push(`invalid screenshot name: ${name}`);
    }
    const buf = readFileSync(join(SHOTS_DIR, name));
    if (buf.length > SHOT_MAX_BYTES) {
      shotErrors.push(`${name} is ${buf.length} bytes (max ${SHOT_MAX_BYTES})`);
    }
    const dims = parseImageDimensions(buf);
    if (!dims) {
      shotErrors.push(`${name} is not a valid PNG or JPEG`);
      continue;
    }
    const longSide = Math.max(dims.width, dims.height);
    const shortSide = Math.min(dims.width, dims.height);
    if (longSide > SHOT_MAX_LONG) {
      shotErrors.push(`${name} long side ${longSide}px > ${SHOT_MAX_LONG}px (${dims.width}x${dims.height})`);
    }
    if (shortSide < SHOT_MIN_SHORT) {
      shotErrors.push(`${name} short side ${shortSide}px < ${SHOT_MIN_SHORT}px (${dims.width}x${dims.height})`);
    }
    summaries.push(`${name}(${dims.format} ${dims.width}x${dims.height} ${buf.length}B)`);
  }

  if (shotErrors.length === 0) {
    pass('screenshots', `cover=${names[0]}; ${summaries.join(', ')}`);
  } else {
    fail('screenshots', shotErrors.join('; '));
  }
}

// ------------------------------------------------------------ 5. main.ts -> tmp dir & dossier_matches

if (!existsSync(MAIN_TS)) {
  fail('main.ts & dossier_matches', `missing ${MAIN_TS}`);
} else if (!kit) {
  fail('main.ts & dossier_matches', 'skipped because vendor/makefun-game.ts failed to load');
} else {
  const tmpOut = mkdtempSync(join(tmpdir(), 'kart-check-'));
  try {
    execFileSync(process.execPath, [MAIN_TS], {
      cwd: ROOT,
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: tmpOut },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 30000,
    });

    const outTree = walkTree(tmpOut);
    const outErrors = [];
    if (outTree.count > OUTPUT_MAX_ENTRIES) {
      outErrors.push(`/output has ${outTree.count} entries (max ${OUTPUT_MAX_ENTRIES})`);
    }
    if (outTree.totalBytes > OUTPUT_MAX_BYTES) {
      outErrors.push(`/output is ${outTree.totalBytes} bytes (max ${OUTPUT_MAX_BYTES})`);
    }

    const dossierPath = join(tmpOut, 'dossier.json');
    if (!existsSync(dossierPath)) {
      outErrors.push('main.ts did not write dossier.json');
    } else {
      const actual = readFileSync(dossierPath);
      if (actual.length > DOSSIER_MAX_BYTES) {
        outErrors.push(`dossier.json is ${actual.length} bytes (max ${DOSSIER_MAX_BYTES})`);
      }
      const parsed = JSON.parse(actual.toString('utf8'));
      if (parsed.schema !== 'makefun/dossier/v1') {
        outErrors.push(`unexpected dossier schema: ${String(parsed.schema)}`);
      }
      const expected = Buffer.from(kit.buildDossier(tmpOut, CAPS));
      if (Buffer.compare(actual, expected) !== 0) {
        outErrors.push(
          `dossier.json does not match buildDossier output byte for byte (actual=${actual.length}B vs expected=${expected.length}B)`,
        );
      } else {
        pass(
          'dossier_matches',
          `${actual.length} bytes, ${parsed.images?.length ?? 0} images, output ${outTree.count} entries / ${outTree.totalBytes} bytes`,
        );
      }
    }

    if (outErrors.length > 0) {
      fail('main.ts & dossier_matches', outErrors.join('; '));
    }
  } catch (err) {
    const stderr = err.stderr ? `\n${err.stderr.toString('utf8').trim()}` : '';
    fail('main.ts & dossier_matches', `${err.message}${stderr}`);
  } finally {
    rmSync(tmpOut, { recursive: true, force: true });
  }
}

console.log('');
if (failed === 0) {
  console.log('ALL CHECKS PASSED');
  process.exit(0);
} else {
  console.error(`${failed} CHECK(S) FAILED`);
  process.exit(1);
}
