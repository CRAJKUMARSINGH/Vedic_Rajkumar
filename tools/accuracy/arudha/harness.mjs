#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * harness.mjs — 1728-case differential sweep: oracle vs production engine.
 *
 * Usage:  node tools/accuracy/arudha/harness.mjs
 * Exit 0: zero divergences.
 * Exit 1: first divergence found — full trace printed to stderr.
 *
 * Fix the engine on divergence; never change the oracle to match.
 */

import { dirname, join, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { arudhaReference } from '../arudhaReference.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..', '..', '..');

const server = await createServer({
  configFile: false,
  logLevel: 'silent',
  appType: 'custom',
  cacheDir: join(ROOT, 'node_modules', '.vite-arudha-harness'),
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, preTransformRequests: false },
  resolve: { alias: { '@': resolvePath(ROOT, 'src') } },
});

let found = 0;

try {
  const { calculateArudhaPada, RASHI_LORDS } = await server.ssrLoadModule(
    '/src/services/jaiminiService.ts'
  );

  outer: for (let asc = 0; asc < 12; asc++) {
    for (let house = 1; house <= 12; house++) {
      const target = (asc + house - 1) % 12;
      const lordName = RASHI_LORDS[target];

      for (let lordSign = 0; lordSign < 12; lordSign++) {
        // Minimal planet list: correct lord at lordSign, others parked away.
        const planets = [
          { name: lordName, rashiIndex: lordSign, degrees: 15, house: lordSign + 1 },
          ...['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn']
            .filter(n => n !== lordName)
            .map((n, i) => ({ name: n, rashiIndex: (lordSign + 3 + i) % 12, degrees: 10, house: ((lordSign + 3 + i) % 12) + 1 })),
        ];

        const expected = arudhaReference(house, asc, lordSign);
        const result = calculateArudhaPada(house, asc, planets);

        if (!result.ok) {
          process.stderr.write(`ENGINE ERROR asc=${asc} house=${house} lordSign=${lordSign}: ${result.error.message}\n`);
          found++;
          process.exitCode = 1;
          break outer;
        }

        const got = result.value.rashiIndex;
        if (got !== expected) {
          const dist = ((lordSign - target + 12) % 12) + 1;
          const raw = (target + 2 * (dist - 1)) % 12;
          const offset = {1:9,4:3,7:3,10:3}[dist];
          process.stderr.write(
            `DIVERGENCE at asc=${asc} house=${house} lordSign=${lordSign}\n` +
            `  target:          ${target}\n` +
            `  dist:            ${dist}\n` +
            `  rawPada:         ${raw}\n` +
            `  offset:          ${offset !== undefined ? offset : 'none'}\n` +
            `  oracle expected: ${expected}\n` +
            `  engine got:      ${got}\n`
          );
          found++;
          process.exitCode = 1;
          break outer;
        }
      }
    }
  }

  if (found === 0) {
    process.stdout.write('OK: 1728 cases, zero divergences. Engine matches oracle.\n');
  } else {
    process.stderr.write(`\nFAIL: divergence found. Fix the engine — never change the oracle.\n`);
  }
} finally {
  await server.close();
}
