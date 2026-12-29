export const pages = [
  {
    path: '/',
    file: 'index.html',
    clientEntry: 'src/pages/home.tsx',
    load: () => import('./pages/home'),
    hydrate: true,
  },
  {
    path: '/privacy-policy',
    file: 'privacy-policy.html',
    title: 'FixMyPrompts Privacy Policy',
    description: 'How FixMyPrompts handles submitted prompts, feedback, and site analytics.',
    load: () => import('./pages/PrivacyPolicy'),
    hydrate: false,
  },
  {
    path: '/contact',
    file: 'contact.html',
    title: 'Contact FixMyPrompts',
    description: 'Contact the FixMyPrompts team with questions or feedback.',
    clientEntry: 'src/pages/Contact.tsx',
    load: () => import('./pages/Contact'),
    hydrate: true,
  },
  {
    path: '/examples',
    file: 'examples.html',
    title: 'AI Prompt Examples: Before and After | FixMyPrompts',
    description: 'See how to improve three AI prompts for explanations, competitor research, and image generation. Try each rough draft in the free prompt improver.',
    load: () => import('./pages/PromptExamples'),
    hydrate: false,
  },
];

export const notFound = {
  path: '/404',
  file: '404.html',
  title: 'Page not found | FixMyPrompts',
  description: 'This page could not be found.',
  load: () => import('./pages/NotFound'),
  hydrate: false,
};

export function pageForPath(path: string) {
  const normalized = path.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  return pages.find(page => page.path === normalized) ?? notFound;
}
