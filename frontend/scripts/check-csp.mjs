// Fails the build if vercel.json's Content-Security-Policy does not allow the
// inline theme script in index.html. Change that script and the hash must change too.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));

const csp = vercel.headers
  .flatMap((h) => h.headers)
  .find((h) => h.key === 'Content-Security-Policy')?.value;
if (!csp) {
  console.error('vercel.json has no Content-Security-Policy header.');
  process.exit(1);
}

const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
let ok = true;
for (const body of inline) {
  const hash = `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`;
  if (!csp.includes(hash)) {
    console.error(`Inline script is not allowed by the CSP. Add ${hash} to script-src in vercel.json.`);
    ok = false;
  }
}
if (!ok) process.exit(1);
console.log(`CSP OK: ${inline.length} inline script(s) allowed by hash.`);
