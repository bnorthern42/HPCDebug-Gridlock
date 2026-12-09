import {fileURLToPath} from 'node:url';

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import {defineConfig} from 'astro/config';

export default defineConfig({
  site: 'https://hpcdebug.com',
  output: 'static',
  integrations: [
    react(),
    sitemap({
      filter: (page) =>
        !page.endsWith('/404/') && !page.includes('/docs/latest/'),
    }),
  ],
  vite: {
    define: {
      'import.meta.env.DOCS_ASSET_ROOT': JSON.stringify(fileURLToPath(
          new URL('./.work/assets/documentation', import.meta.url))),
      'import.meta.env.DOCS_VERSIONS_ROOT': JSON.stringify(fileURLToPath(
          new URL('./.work/generated/versions', import.meta.url))),
      'import.meta.env.DOCS_API_ROOT': JSON.stringify(fileURLToPath(
          new URL('./.work/generated/api', import.meta.url))),
    },
  },
  devToolbar: {enabled: false},
});
