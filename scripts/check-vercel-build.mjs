import { existsSync } from 'node:fs';
import { z } from 'zod';

const blockedPaths = [
  'public/answers',
  'public/a',
  'src/data/jataks/JATAKS_DATABASE.json',
];

const blocked = blockedPaths.filter(path => existsSync(path));
if (blocked.length) {
  console.error(`Vercel build blocked by private asset paths: ${blocked.join(', ')}`);
  process.exitCode = 1;
}

const config = z.object({
  VITE_SUPABASE_URL: z.string().url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(20),
  VITE_CLERK_PUBLISHABLE_KEY: z.string().startsWith('pk_'),
}).safeParse(process.env);
if (!config.success) {
  const invalid = config.error.issues.map(issue => issue.path.join('.'));
  console.error(`Vercel build is missing or has invalid configuration: ${invalid.join(', ')}`);
  process.exitCode = 1;
}
