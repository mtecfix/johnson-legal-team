import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { PAGES } from './scripts/pages.config.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));

// Puts each page's original <head> and body <script> tags into its shell after Vite has processed the
// HTML, so Vite never rewrites them (it would otherwise try to bundle preview-style.css and the scripts).
function legacyShell() {
  const inject = (html, placeholder, file) => {
    if (!html.includes(placeholder)) throw new Error(`${placeholder} missing from shell`);
    const text = fs.readFileSync(path.join(root, 'legacy', file), 'utf8');
    return html.replace(placeholder, () => text);
  };
  return {
    name: 'jlt-legacy-shell',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const slug = path.basename(ctx.filename || ctx.path, '.html');
        if (!PAGES.includes(slug)) return html;
        html = inject(html, '<!--legacy-head-->', `${slug}.head.html`);
        return inject(html, '<!--legacy-scripts-->', `${slug}.scripts.html`);
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), legacyShell()],
  base: './',
  // The static site (minus the React pages), built by scripts/prepare-public.mjs.
  publicDir: '.legacy-site',
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      input: Object.fromEntries(PAGES.map((slug) => [slug, path.join(root, `${slug}.html`)])),
      // One shared chunk for React itself instead of a name borrowed from whichever module came first.
      output: { manualChunks: (id) => (id.includes('/node_modules/') ? 'react' : undefined) },
    },
  },
});
