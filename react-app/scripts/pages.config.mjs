// Which static pages are ported to React, and where things live.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The static site lives at the repo root; deploy/build_site.py publishes it to the bucket.
export const SOURCE_DIR = path.resolve(APP_DIR, '..');

// Public pages. Portal/admin pages (Cognito, API clients) and the A/B/C/D variants are not ported;
// they are served unchanged next to the React pages (see scripts/prepare-public.mjs).
export const PAGES = [
  'index',
  'about',
  'contact',
  'blog',
  'practice-areas',
  'personal-injury',
  'expungements',
  'misdemeanors',
  'probate-estate-planning',
  'traffic-tickets',
  'privacy-policy',
  'terms-of-service',
];

export function componentName(slug) {
  if (slug === 'index') return 'Home';
  return slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
}
