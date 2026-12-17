#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * check-flag-expiry.mjs — fail the build if any flag is past its killBy date.
 *
 * Reads FLAG_META from src/features/flags/config.ts via a minimal text
 * extraction (avoids a full TS compilation just for this check).
 *
 * Usage: node scripts/check-flag-expiry.mjs
 * Exit 0: all flags within their lifecycle.
 * Exit 1: one or more flags past killBy — named in the error.
 */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const today = new Date();
today.setHours(0, 0, 0, 0);

// Minimal extraction of FLAG_META from the TS source without compiling it.
// Reads the killBy and owner values directly from the source text.
const configSrc = readFileSync(
  join(ROOT, 'src', 'features', 'flags', 'config.ts'),
  'utf8'
);

// Extract FLAG_META block
const metaMatch = configSrc.match(/FLAG_META[^=]*=\s*\{([\s\S]*?)\};/);
if (!metaMatch) {
  console.log('check-flag-expiry: FLAG_META not found, nothing to check.');
  process.exit(0);
}

// Parse each flag entry
const entryRe = /(\w+)\s*:\s*\{([^}]+)\}/g;
let match;
let overdue = 0;

while ((match = entryRe.exec(metaMatch[1])) !== null) {
  const flagName = match[1];
  const body = match[2];
  const killByMatch = body.match(/killBy\s*:\s*['"]([^'"]+)['"]/);
  const ownerMatch = body.match(/owner\s*:\s*['"]([^'"]+)['"]/);
  if (!killByMatch) continue;
  const killBy = new Date(killByMatch[1]);
  killBy.setHours(0, 0, 0, 0);
  if (today > killBy) {
    console.error(
      `Flag ${flagName} is past killBy ${killByMatch[1]} (owner: ${ownerMatch?.[1] ?? 'unknown'}). Promote or delete before merge.`
    );
    overdue++;
  }
}

if (overdue > 0) {
  console.error(`\n${overdue} flag(s) past killBy. Build blocked.`);
  process.exit(1);
}

console.log('check-flag-expiry: all flags within lifecycle.');
