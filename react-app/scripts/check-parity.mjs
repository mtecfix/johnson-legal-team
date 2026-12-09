// Content parity: renders every React page in a DOM (the same client path a browser uses: createRoot +
// flushSync, refs applied) and compares it with the <body> of the source page, node by node.
//
// Compared: every element, its tag, every attribute and its exact value (style text included, byte for
// byte), every text node, in order.
// Ignored, by design:
//   - <script> elements: they are not rendered by React; check-dist.mjs verifies they are all still
//     loaded, in the original order.
//   - HTML comments: not content, never rendered.
//   - whitespace differences inside text: runs of spaces/newlines are compared as one space. Browsers
//     render them identically here; no page or stylesheet uses `white-space: pre*` (asserted below).
//   - whitespace-only text directly inside table/tr/select etc., which browsers never render.
//
// Any React warning (console.error) during render also fails the check.
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { APP_DIR, SOURCE_DIR, PAGES, componentName } from './pages.config.mjs';
import { isDroppedWhitespace } from './dom-rules.mjs';

const WS = /[ \t\n\r\f]+/g;

// --- guard the whitespace assumption ---
for (const f of ['preview-style.css', 'combined-style.css', 'style.css', ...PAGES.map((s) => `${s}.html`)]) {
  const p = path.join(SOURCE_DIR, f);
  if (fs.existsSync(p) && /white-space\s*:\s*(pre|break-spaces)/i.test(fs.readFileSync(p, 'utf8'))) {
    throw new Error(`${f} uses white-space: pre*; whitespace-insensitive comparison is no longer valid`);
  }
}

function canon(node) {
  // -> array of tokens describing the subtree
  const out = [];
  const walk = (n) => {
    const kids = [];
    for (const c of n.childNodes) {
      if (c.nodeType === 8) continue;
      if (c.nodeType === 1 && c.localName === 'script') continue;
      if (c.nodeType === 3) {
        const last = kids[kids.length - 1];
        if (typeof last === 'string') kids[kids.length - 1] = last + c.data;
        else kids.push(c.data);
        continue;
      }
      if (c.nodeType === 1) kids.push(c);
    }
    for (const k of kids) {
      if (typeof k === 'string') {
        const t = k.replace(WS, ' ');
        if (t === ' ' && isDroppedWhitespace(n.localName)) continue;
        if (t === '') continue;
        out.push(`text ${JSON.stringify(t)}`);
        continue;
      }
      const attrs = [...k.attributes].map((a) => `${a.name}=${JSON.stringify(a.value)}`).sort();
      out.push(`<${k.localName} ${attrs.join(' ')}>`);
      if (k.localName === 'style' || k.localName === 'textarea') {
        out.push(`raw ${JSON.stringify(k.textContent)}`);
      } else {
        walk(k);
      }
      out.push(`</${k.localName}>`);
    }
  };
  walk(node);
  return out;
}

function firstDiff(a, b) {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] !== b[i]) {
      const ctx = a.slice(Math.max(0, i - 3), i).join('\n      ');
      return `token ${i}:\n    context:\n      ${ctx}\n    source: ${a[i] ?? '(end)'}\n    react:  ${b[i] ?? '(end)'}`;
    }
  }
  return null;
}

const vite = await createServer({
  root: APP_DIR,
  configFile: path.join(APP_DIR, 'vite.config.js'),
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});

let failures = 0;
const errors = [];
const origError = console.error;
console.error = (...args) => errors.push(args.map(String).join(' '));

try {
  // Native imports: Vite externalizes node_modules in SSR, so the page modules get this same React instance.
  const { createRoot } = await import('react-dom/client');
  const { flushSync } = await import('react-dom');
  const React = (await import('react')).default;

  for (const slug of PAGES) {
    const source = new JSDOM(fs.readFileSync(path.join(SOURCE_DIR, `${slug}.html`), 'utf8')).window.document;
    const want = canon(source.body);

    const dom = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="root"></div></body></html>', { pretendToBeVisual: true });
    const g = globalThis;
    const saved = {};
    for (const k of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLIFrameElement', 'Node', 'Event', 'MutationObserver']) {
      saved[k] = Object.getOwnPropertyDescriptor(g, k);
      Object.defineProperty(g, k, { value: dom.window[k] ?? dom.window, configurable: true, writable: true });
    }
    g.window = dom.window;
    errors.length = 0;
    try {
      const mod = await vite.ssrLoadModule(`/src/pages/${componentName(slug)}Page.jsx`);
      const root = createRoot(dom.window.document.getElementById('root'));
      flushSync(() => root.render(React.createElement(mod.default)));
      const got = canon(dom.window.document.getElementById('root'));
      const diff = firstDiff(want, got);
      const elements = want.filter((t) => t.startsWith('<')).length;
      const texts = want.filter((t) => t.startsWith('text ')).length;
      if (diff) { failures++; console.log(`FAIL ${slug}: ${diff}`); }
      else if (errors.length) { failures++; console.log(`FAIL ${slug}: React reported:\n  ${errors.join('\n  ')}`); }
      else console.log(`ok   ${slug}: ${elements} elements, ${texts} text nodes identical`);
      root.unmount();
    } finally {
      for (const [k, d] of Object.entries(saved)) {
        if (d) Object.defineProperty(g, k, d);
        else delete g[k];
      }
      dom.window.close();
    }
  }
} finally {
  console.error = origError;
  await vite.close();
}

if (failures) {
  console.log(`\ncheck-parity: ${failures} page(s) differ from the source HTML`);
  process.exit(1);
}
console.log(`\ncheck-parity: all ${PAGES.length} pages render the same content as the source HTML`);
