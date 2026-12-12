// Writes .env for the local Supabase started with `npx supabase start`.
// Usage: npm run setup:local
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

/** Reads `supabase status` and returns its values as an object. */
function readStatus() {
  const output = execSync('npx supabase status -o env', { encoding: 'utf8' });
  return Object.fromEntries(
    output
      .split(/\r?\n/)
      .map((line) => line.match(/^([A-Z_]+)="?([^"]*)"?$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value]),
  );
}

/** Builds the .env text from the local Supabase values. */
function buildEnv(status) {
  const url = status.API_URL;
  const anon = status.ANON_KEY || status.PUBLISHABLE_KEY;
  const service = status.SERVICE_ROLE_KEY || status.SECRET_KEY;
  if (!url || !anon || !service) {
    throw new Error('Local Supabase keys not found. Is Docker running and did `npx supabase start` finish?');
  }
  return [
    `VITE_SUPABASE_URL=${url}`,
    `VITE_SUPABASE_ANON_KEY=${anon}`,
    'VITE_OLLAMA_MODEL=qwen2.5:3b',
    `SUPABASE_SERVICE_ROLE_KEY=${service}`,
    '',
  ].join('\n');
}

try {
  writeFileSync(new URL('../.env', import.meta.url), buildEnv(readStatus()));
  console.log('.env written for local Supabase.');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
