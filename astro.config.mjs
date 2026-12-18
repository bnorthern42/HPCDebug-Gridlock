import {fileURLToPath} from 'node:url';

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import {defineConfig} from 'astro/config';

export default defineConfig({
  site: 'https://hpcdebug.com',
  output: 'static',
  redirects: {
    '/docs/user/gdb-reference/': '/docs/reference/gdb/',
  },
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
      head: [
        {
          tag: 'meta',
          attrs: {property: 'og:type', content: 'website'},
        },
        {
          tag: 'meta',
          attrs: {property: 'og:site_name', content: 'HPCDebug.com'},
        },
        {
          tag: 'meta',
          attrs: {property: 'og:image', content: 'https://hpcdebug.com/og-card.png?v=1'},
        },
        {
          tag: 'meta',
          attrs: {property: 'og:image:width', content: '1200'},
        },
        {
          tag: 'meta',
          attrs: {property: 'og:image:height', content: '630'},
        },
        {
          tag: 'meta',
          attrs: {name: 'twitter:card', content: 'summary_large_image'},
        },
        {
          tag: 'meta',
          attrs: {name: 'twitter:image', content: 'https://hpcdebug.com/og-card.png?v=1'},
        },
        {
          tag: 'script',
          content:
            'try{const t=localStorage.getItem("hpcdebug-theme")||localStorage.getItem("starlight-theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;localStorage.setItem("hpcdebug-theme",t);localStorage.setItem("starlight-theme",t);}}catch{}',
        },
      ],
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
            {label: 'Why GridLock & Scope', link: '/docs/project/why-gridlock/'},
            {label: 'User Guide Portal', link: '/docs/user/'},
            {label: 'Developer Guide Portal', link: '/docs/developer/'},
            {label: 'Reference Manuals Index', link: '/docs/reference/'},
            {label: 'C++ Reference (src)', link: '/docs/cpp/'},
            {label: 'Testing Reference', link: '/docs/cpp/testing/'},
            {label: 'Plugin ABI & Headers', link: '/docs/cpp/plugin/'},
          ],
        },
        {
          label: 'Runtimes, Assembly & Language References',
          items: [{autogenerate: {directory: 'docs/reference'}}],
        },
        {
          label: 'User Documentation',
          items: [{autogenerate: {directory: 'docs/user'}}],
        },
        {
          label: 'Developer Documentation',
          items: [{autogenerate: {directory: 'docs/developer'}}],
        },
        {
          label: 'Project & Governance',
          items: [
            {label: 'Contributing', link: '/docs/project/contributing/'},
            {label: 'Security Policy', link: '/docs/project/security/'},
            {label: 'Accessibility Statement', link: '/docs/project/accessibility/'},
            {label: 'Code of Conduct', link: '/docs/project/code-of-conduct/'},
            {label: 'License', link: '/docs/project/license/'},
            {label: 'Privacy & Legal', link: '/legal/'},
          ],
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
