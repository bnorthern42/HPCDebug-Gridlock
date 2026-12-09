import {fileURLToPath} from 'node:url';

import react from '@astrojs/react';
import {defineConfig} from 'astro/config';

export default defineConfig({
  site: 'https://hpcdebug.com',
  output: 'static',
  integrations: [react()],
  vite: {
    define: {
      'import.meta.env.DOCS_ASSET_ROOT': JSON.stringify(fileURLToPath(
          new URL('./.work/assets/documentation', import.meta.url))),
    },
  },
  devToolbar: {enabled: false},
});
