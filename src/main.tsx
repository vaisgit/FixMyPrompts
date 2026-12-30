import { createRoot, hydrateRoot } from 'react-dom/client';
import { pageForPath } from './site-pages';
import './index.css';

async function renderPage() {
  const root = document.getElementById('root');
  if (!root) return;

  const page = pageForPath(root.dataset.page ?? window.location.pathname);
  const { default: Page } = await page.load();
  if (root.dataset.page) {
    hydrateRoot(root, <Page path={page.path} />);
  } else {
    createRoot(root).render(<Page path={page.path} />);
  }
}

void renderPage();
