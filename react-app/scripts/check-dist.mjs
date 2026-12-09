// Checks the built site (dist/) against the source pages. Runs after `vite build`.
//
// For every React page:
//   - everything before <body> (doctype, <html lang>, the whole <head>) is the source text byte for byte,
//     plus only the tags Vite adds for the React bundle (module script, modulepreload)
//   - the body contains #root, then every original body <script> in the original order with the same
//     attributes; inline scripts are loaded from legacy-inline/ with byte-identical code; JSON-LD stays inline
//   - every local file the page references (href/src, scripts, stylesheets, images) exists in dist/
// And dist/ contains every file of the static site build (deploy/build_site.py), unchanged.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { JSDOM } from 'jsdom';
import { APP_DIR, SOURCE_DIR, PAGES } from './pages.config.mjs';

const DIST = path.join(APP_DIR, 'dist');
const PUBLIC = path.join(APP_DIR, '.legacy-site');
const problems = [];
const fail = (msg) => problems.push(msg);

const md5 = (file) => crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex');

function listFiles(dir) {
  return fs.readdirSync(dir, { recursive: true })
    .map((f) => f.split(path.sep).join('/'))
    .filter((f) => fs.statSync(path.join(dir, f)).isFile());
}

const VITE_TAG = /^\s*(<script type="module" crossorigin src="\.\/assets\/[\w.-]+\.js"><\/script>|<link rel="modulepreload" crossorigin href="\.\/assets\/[\w.-]+\.js">)/;

function scriptSignature(s, inlineFile) {
  const attrs = [...s.attributes].filter((a) => a.name !== 'defer' && !(inlineFile && a.name === 'src'))
    .map((a) => `${a.name}=${a.value}`).sort().join(' ');
  return `${s.getAttribute('src') && !inlineFile ? s.getAttribute('src') : 'inline'} [${attrs}]`;
}

for (const slug of PAGES) {
  const srcHtml = fs.readFileSync(path.join(SOURCE_DIR, `${slug}.html`), 'utf8');
  const distFile = path.join(DIST, `${slug}.html`);
  if (!fs.existsSync(distFile)) { fail(`${slug}: dist/${slug}.html missing`); continue; }
  const distHtml = fs.readFileSync(distFile, 'utf8');

  // 1. Everything up to </head> is the source text plus Vite's own tags just before </head>.
  const srcHeadEnd = srcHtml.search(/<\/head>/i);
  const distHeadEnd = distHtml.search(/<\/head>/i);
  const srcBefore = srcHtml.slice(0, srcHeadEnd);
  const distBefore = distHtml.slice(0, distHeadEnd);
  if (!distBefore.startsWith(srcBefore)) {
    let i = 0;
    while (srcBefore[i] === distBefore[i]) i++;
    fail(`${slug}: <head> differs from source at char ${i}: ${JSON.stringify(srcBefore.slice(i, i + 60))} vs ${JSON.stringify(distBefore.slice(i, i + 60))}`);
  } else {
    let extra = distBefore.slice(srcBefore.length);
    let m;
    while ((m = VITE_TAG.exec(extra))) extra = extra.slice(m[0].length);
    if (extra.trim()) fail(`${slug}: unexpected content added to <head>: ${JSON.stringify(extra.trim().slice(0, 120))}`);
  }
  // Text between </head> and <body ...> is unchanged.
  const between = (h) => h.slice(h.search(/<\/head>/i), h.search(/<body[^>]*>/i) + h.match(/<body[^>]*>/i)[0].length);
  if (between(srcHtml) !== between(distHtml)) fail(`${slug}: text between </head> and <body> changed`);
  // Nothing may follow </body> except </html>: content there would be parsed into the body a second time.
  const tailAt = distHtml.search(/<\/body>/i);
  if (tailAt >= 0 && !/^<\/body>\s*(<\/html>\s*)?$/i.test(distHtml.slice(tailAt))) fail(`${slug}: content after </body> in dist`);

  // 2. Body scripts.
  const srcDoc = new JSDOM(srcHtml).window.document;
  const distDoc = new JSDOM(distHtml).window.document;
  const kids = [...distDoc.body.children];
  if (kids[0]?.id !== 'root' || kids[0].childNodes.length) fail(`${slug}: body must start with an empty <div id="root">`);
  const srcScripts = [...srcDoc.body.querySelectorAll('script')];
  const distScripts = kids.slice(1);
  if (distScripts.some((el) => el.localName !== 'script')) fail(`${slug}: body has elements other than #root and scripts`);
  if (srcScripts.length !== distScripts.length) {
    fail(`${slug}: ${srcScripts.length} scripts in source, ${distScripts.length} in dist`);
  } else {
    srcScripts.forEach((s, i) => {
      const d = distScripts[i];
      const type = (s.getAttribute('type') || '').toLowerCase();
      if (type === 'application/ld+json') {
        if (d.outerHTML !== s.outerHTML) fail(`${slug}: JSON-LD script #${i + 1} changed`);
        return;
      }
      if (!d.hasAttribute('defer')) fail(`${slug}: script #${i + 1} is not deferred`);
      const inline = !s.hasAttribute('src');
      if (scriptSignature(s, false) !== scriptSignature(d, inline)) {
        fail(`${slug}: script #${i + 1} is ${scriptSignature(d, inline)}, source has ${scriptSignature(s, false)}`);
      }
      if (inline) {
        const file = path.join(DIST, d.getAttribute('src'));
        if (!fs.existsSync(file)) fail(`${slug}: ${d.getAttribute('src')} missing`);
        else if (fs.readFileSync(file, 'utf8') !== s.textContent) fail(`${slug}: ${d.getAttribute('src')} is not byte-identical to inline script #${i + 1}`);
      }
    });
  }

  // 3. Local references resolve inside dist/.
  const refs = new Set();
  for (const el of [...srcDoc.querySelectorAll('[href], [src]'), ...distDoc.querySelectorAll('script[src]')]) {
    const v = el.getAttribute('href') ?? el.getAttribute('src');
    if (/^([a-z][a-z0-9+.-]*:|#|\/\/|\/)/i.test(v) || v === '') continue; // external, anchor, root-absolute
    refs.add(v.split(/[?#]/)[0]);
  }
  for (const r of refs) {
    const candidates = [r, `${r}.html`, path.posix.join(r, 'index.html')];
    if (!candidates.some((c) => fs.existsSync(path.join(DIST, decodeURIComponent(c))) && fs.statSync(path.join(DIST, decodeURIComponent(c))).isFile())) {
      fail(`${slug}: references "${r}", which is not in dist/`);
    }
  }
}

// 4. dist/ carries the static site unchanged.
for (const f of listFiles(PUBLIC)) {
  const d = path.join(DIST, f);
  if (!fs.existsSync(d)) fail(`static file missing from dist: ${f}`);
  else if (md5(d) !== md5(path.join(PUBLIC, f))) fail(`static file changed in dist: ${f}`);
}

if (problems.length) {
  console.error(problems.map((p) => `FAIL ${p}`).join('\n'));
  console.error(`\ncheck-dist: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`check-dist: ${PAGES.length} pages keep their original <head> and scripts; ${listFiles(PUBLIC).length} static files carried over unchanged`);
