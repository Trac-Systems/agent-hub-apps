// Refuse a list that a released AgentHub cannot read.
// Hubs before 0.2.26 discard the WHOLE online list when one manifest fails their schema, fall back to the list bundled
// with them and can no longer update themselves (12-02: Gator 0.1.36 / Rocket 0.1.4 added keys[].shareable, which
// hubs 0.2.0-0.2.11 reject; their users lost Rocket and Challenge for two days). From 0.2.26 a hub skips only the
// release it cannot read, so for those the check only warns, except for the AgentHub release itself, which every
// hub must be able to read to update.
//   node scripts/hub-compat.mjs <hub git dir> <index.json>
// ACCEPT_UNREADABLE="0.2.0-0.2.11" accepts known stranded versions explicitly (the owner decides).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [hubDir, indexFile] = process.argv.slice(2);
if (!hubDir || !indexFile) { console.error('usage: node scripts/hub-compat.mjs <hub git dir> <index.json>'); process.exit(2); }
const parse = v => v.replace(/^v/, '').split('.').map(Number);
const cmp = (a, b) => { const x = parse(a), y = parse(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
const accepted = (() => {
  const m = /^(\d+\.\d+\.\d+)-(\d+\.\d+\.\d+)$/.exec(process.env.ACCEPT_UNREADABLE ?? '');
  return m ? v => cmp(v, m[1]) >= 0 && cmp(v, m[2]) <= 0 : () => false;
})();
const tags = execFileSync('git', ['-C', hubDir, 'tag', '--list', 'v*'], { encoding: 'utf8' }).split('\n')
  .filter(t => /^v\d+\.\d+\.\d+$/.test(t) && cmp(t, '0.2.0') >= 0).sort(cmp);
const index = JSON.parse(readFileSync(indexFile, 'utf8'));
const manifests = index.apps.map(e => e.manifest).filter(m => m && typeof m === 'object');
const work = mkdtempSync(join(tmpdir(), 'hub-compat-'));
let failures = 0, warnings = 0;
try {
  for (const tag of tags) {
    const dir = join(work, tag);
    execFileSync('mkdir', ['-p', dir]);
    execFileSync('sh', ['-c', `git -C "$0" archive "$1" src schema | tar -x -C "$2"`, hubDir, tag, dir]);
    const { requireManifest } = await import(pathToFileURL(join(dir, 'src/manifest/validate.mjs')).href);
    const skipsOne = cmp(tag, '0.2.26') >= 0;
    for (const manifest of manifests) {
      try { requireManifest(structuredClone(manifest)); }
      catch (error) {
        const line = `${tag} cannot read ${manifest.id} ${manifest.version}: ${error.message}`;
        if ((skipsOne && manifest.id !== 'agent-hub') || accepted(tag.slice(1))) { warnings++; console.log('note: ' + line); }
        else { failures++; console.log('REFUSED: ' + line); }
      }
    }
  }
} finally { rmSync(work, { recursive: true, force: true }); }
console.log(`hub-compat: ${tags.length} hub versions, ${manifests.length} releases, ${failures} refused, ${warnings} notes`);
process.exit(failures ? 1 : 0);
