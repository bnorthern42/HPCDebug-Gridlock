import {fileURLToPath} from 'node:url';

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import {defineConfig} from 'astro/config';

export default defineConfig({
  site: 'https://hpcdebug.com',
  output: 'static',
  build: {
    inlineStylesheets: 'never',
  },
  integrations: [
    starlight({
      title: 'GridLock Documentation',
      description: 'Guides and technical documentation for GridLock, a C++23 and Qt6 HPC/MPI debugger and IDE.',
      favicon: '/icon.png',
      pagefind: false,
      disable404Route: true,
      customCss: [
        './src/styles/global.css',
        './src/styles/starlight-linear.css',
      ],
      components: {
        Header: './src/components/starlight/Header.astro',
      },
      sidebar: [
        {
          label: 'Overview',
          items: [
            {label: 'Documentation Hub', link: '/docs/'},
            {label: 'User Guide Portal', link: '/docs/user/'},
            {label: 'Developer Guide Portal', link: '/docs/developer/'},
            {label: 'C++ Reference (src)', link: '/docs/cpp/'},
            {label: 'Testing Reference', link: '/docs/cpp/testing/'},
            {label: 'Plugin ABI & Headers', link: '/docs/cpp/plugin/'},
          ],
        },
        {
          label: 'User Documentation',
          items: [{autogenerate: {directory: 'docs/user'}}],
        },
        {
          label: 'Developer Documentation',
          items: [{autogenerate: {directory: 'docs/developer'}}],
        },
      ],
    }),
    react(),
    sitemap({
      filter: (page) =>
        !page.endsWith('/404/') && !page.includes('/docs/latest/'),
    }),
  ],
  vite: {
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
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
