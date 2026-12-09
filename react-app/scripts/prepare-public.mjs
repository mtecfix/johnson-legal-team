// Builds the Vite public directory (.legacy-site) from the static site, so every link, image, stylesheet
// and script the pages reference resolves exactly as it does in the bucket.
//
//   1. deploy/build_site.py   the same build (and deploy/exclude.txt) that is deployed to S3
//   2. remove the ported pages    React renders those (shells: react-app/<slug>.html)
//   3. add legacy/inline/*.js     the original inline scripts, now loaded with `defer`
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { APP_DIR, SOURCE_DIR, PAGES } from './pages.config.mjs';

const OUT = path.join(APP_DIR, '.legacy-site');
fs.rmSync(OUT, { recursive: true, force: true });

const python = process.platform === 'win32' ? 'python' : 'python3';
const built = spawnSync(python, [path.join(SOURCE_DIR, 'deploy', 'build_site.py'), OUT], { stdio: 'inherit' });
if (built.status !== 0) process.exit(built.status ?? 1);
fs.rmSync(path.join(OUT, '.site-build'), { force: true });

for (const slug of PAGES) {
  const page = path.join(OUT, `${slug}.html`);
  if (!fs.existsSync(page)) throw new Error(`${slug}.html is not in the static site build`);
  fs.rmSync(page);
}

const inlineDir = path.join(APP_DIR, 'legacy', 'inline');
fs.mkdirSync(path.join(OUT, 'legacy-inline'));
for (const f of fs.readdirSync(inlineDir)) fs.copyFileSync(path.join(inlineDir, f), path.join(OUT, 'legacy-inline', f));
console.log(`prepare-public: ${path.relative(APP_DIR, OUT)} ready (static site minus ${PAGES.length} React pages)`);
