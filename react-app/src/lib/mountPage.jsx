import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

// Renders a page once, synchronously, into #root.
//
// The page's original scripts (Bootstrap, chat-widget.js, footer-script.js, search.js and the inline
// scripts) are loaded after this module with `defer`, so they run after the markup exists and before
// DOMContentLoaded, exactly as they did on the static page. They change the DOM directly (navigation
// login link, chat widget, carousels), so React must never re-render the page after this first commit.
export function mountPage(Page) {
  const root = createRoot(document.getElementById('root'));
  flushSync(() => root.render(<Page />));
}
