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
          label: 'Get Started',
          items: [
            {label: 'Installation and Building', link: '/docs/user/installation-and-building/'},
            {label: 'Quickstart and Workflows', link: '/docs/user/quickstart-and-workflows/'},
            {label: 'Tutorials Walkthrough', link: '/docs/user/tutorials-walkthrough/'},
            {label: 'GridLock Screenshot Gallery', link: '/docs/user/gallery/'},
            {label: 'Why GridLock & Scope', link: '/docs/project/why-gridlock/'},
            {label: 'Documentation Hub', link: '/docs/'},
          ],
        },
        {
          label: 'User Guide',
          items: [
            {
              label: 'Workspace & Editor',
              items: [
                {label: 'User Manual: UI and Debugging Reference', link: '/docs/user/user-manual-ui-and-debugging/'},
                {label: 'View Modes and Central Workspace Layout', link: '/docs/user/view-modes-and-layout/'},
                {label: 'Vim Modal Editing', link: '/docs/user/vim-modal-editing/'},
                {label: 'Emacs Editing Mode', link: '/docs/user/emacs-mode/'},
                {label: 'Keyboard Shortcuts and Quick Reference', link: '/docs/user/keyboard-shortcuts-and-reference/'},
                {label: 'Snippets & Live Templates', link: '/docs/user/snippets/'},
                {label: 'Build, Code Diagnostics and Find in Files', link: '/docs/user/build-and-find-in-files/'},
                {label: 'Reference Manual and Package Manager Search', link: '/docs/user/reference-manual-and-package-search/'},
                {label: 'CLI Batch Mode & MCP Server', link: '/docs/user/cli-and-automation/'},
              ],
            },
            {
              label: 'MPI, OpenMP & Profiling',
              collapsed: true,
              items: [
                {label: 'MPI Diagnostics and HPC Analysis', link: '/docs/user/mpi-diagnostics-and-hpc-analysis/'},
                {label: 'MPI Message Queue (MPIR / mqs_) & Derived MPI_Datatype Inspector', link: '/docs/user/mpi-message-queue-inspector/'},
                {label: 'MPI RMA Audits & Replay', link: '/docs/user/mpi-rma-and-deterministic-replay/'},
                {label: 'Server Rack View', link: '/docs/user/server-rack-view/'},
                {label: 'OpenMP Logical Region, Task, Sync, and Affinity Inspector (OMPD)', link: '/docs/user/openmp-ompd-inspector/'},
                {label: 'Hybrid MPI + OpenMP Debugging', link: '/docs/user/hybrid-mpi-openmp-debugging/'},
                {label: 'Hybrid MPI + OpenMP Fortran Debugging Tutorial', link: '/docs/user/tutorial-fortran-openmp/'},
                {label: 'LLNL Caliper Integration', link: '/docs/user/caliper-integration/'},
                {label: 'Caliper Example: Matrix Multiplication', link: '/docs/user/caliper-matmul-example/'},
              ],
            },
            {
              label: 'Memory, Registers & Binary Analysis',
              collapsed: true,
              items: [
                {label: 'Memory, Reverse Engineering, and Profiling', link: '/docs/user/memory-reverse-engineering-and-profiling/'},
                {label: 'Registers and SIMD Vector Inspection', link: '/docs/user/registers-and-simd-inspection/'},
                {label: 'Struct Layout, Cache-Line Inspector, and Typed Memory Overlays', link: '/docs/user/struct-layout-and-cache-line-inspector/'},
              ],
            },
            {
              label: 'Configuration & Remote Targets',
              collapsed: true,
              items: [
                {label: 'Configuration and Customization', link: '/docs/user/configuration-and-customization/'},
                {label: 'Preferences Reference (Edit -> Preferences / Ctrl+,)', link: '/docs/user/preferences/'},
                {label: 'Global init.lua Configuration', link: '/docs/user/init-lua/'},
                {label: 'Custom GridLock Distributions', link: '/docs/user/custom-distributions/'},
                {label: 'Remote Target (remote.toml) Guide & Tutorials', link: '/docs/user/remote-toml-guide/'},
                {label: 'TOML Configuration Reference', link: '/docs/user/toml-configuration-reference/'},
                {label: 'Using Plugins in GridLock', link: '/docs/user/plugins/'},
              ],
            },
          ],
        },
        {
          label: 'Runtimes, Assembly & Language References',
          collapsed: true,
          items: [
            {label: 'Reference Manuals Index', link: '/docs/reference/'},
            {label: 'GDB Reference & Cheat Sheet', link: '/docs/reference/gdb/'},
            {label: 'MPI Reference', link: '/docs/reference/mpi/'},
            {label: 'OpenMP Reference', link: '/docs/reference/openmp/'},
            {label: 'POSIX Threads (Pthreads) Reference', link: '/docs/reference/pthreads/'},
            {label: 'Slurm Workload Manager Reference', link: '/docs/reference/slurm/'},
            {label: 'x86-64 Assembly Reference', link: '/docs/reference/asm-x86-64/'},
            {label: 'ARMv8-A (AArch64) Assembly Reference', link: '/docs/reference/asm-armv8/'},
            {label: 'C++ (C++17/20/23) Reference', link: '/docs/reference/cpp/'},
            {label: 'C (C11/17/23) Reference', link: '/docs/reference/c/'},
            {label: 'Fortran (90-2018) Reference', link: '/docs/reference/fortran/'},
          ],
        },
        {
          label: 'Developer & Plugin Docs',
          collapsed: true,
          items: [
            {label: 'Developer Guide Portal', link: '/docs/developer/'},
            {label: 'Developer Architecture and Testing', link: '/docs/developer/developer-architecture-and-testing/'},
            {label: 'C++23 & Qt6 Developer Reference', link: '/docs/developer/cpp23-and-qt6-developer-reference/'},
            {label: 'C++ Reference (src)', link: '/docs/cpp/'},
            {label: 'Testing Reference', link: '/docs/cpp/testing/'},
            {
              label: 'Plugin API & ABI v2.1',
              collapsed: true,
              items: [
                {label: 'Plugin ABI & Headers', link: '/docs/cpp/plugin/'},
                {label: 'GridLock Plugin API Documentation (ABI v2.1)', link: '/docs/developer/plugin-api-hub/'},
                {label: 'Plugin Architecture, Lifecycle & Security', link: '/docs/developer/plugin-architecture-and-lifecycle/'},
                {label: 'Plugin Authoring Guide', link: '/docs/developer/plugin-authoring/'},
                {label: 'Plugin Authoring, UI Surfaces & Build Recipes', link: '/docs/developer/plugin-authoring-and-ui-surfaces/'},
                {label: 'GridLock C99 Plugin ABI Reference', link: '/docs/developer/plugin-c99-abi/'},
                {label: 'C99 Plugin ABI Reference (Migrated)', link: '/docs/developer/plugin-c99-abi-reference/'},
                {label: 'GridLock C++23 Plugin & Host Extension Guide', link: '/docs/developer/plugin-cpp23-api/'},
                {
                  label: 'Lua Scripting API (gl.*)',
                  collapsed: false,
                  items: [
                    {label: 'Lua API Hub', link: '/docs/developer/lua-api/'},
                    {label: 'Lua Editor & Hooks API', link: '/docs/developer/lua-editor-and-hooks/'},
                    {label: 'Lua Debugger & MPI API', link: '/docs/developer/lua-debugger-api/'},
                    {label: 'Lua UI, Panels & Colors API', link: '/docs/developer/lua-ui-and-panels/'},
                    {label: 'Lua Layout API', link: '/docs/developer/lua-layout-api/'},
                    {label: 'Lua Git & MCP API', link: '/docs/developer/lua-git-and-mcp-api/'},
                  ],
                },
              ],
            },
            {
              label: 'Audits & Roadmaps',
              collapsed: true,
              items: [
                {label: 'Project Roadmap (Root)', link: '/docs/developer/project/roadmap/'},
                {label: 'GridLock v0.18.0 Roadmap', link: '/docs/developer/roadmap-v0-18/'},
                {label: 'GridLock v0.17 Roadmap', link: '/docs/developer/roadmap/'},
                {label: 'GridLock Stability & Code Quality Audit (v0.10.0 - v0.15.0-stability-run)', link: '/docs/developer/audits/stability-audit-v0-10-0/'},
                {label: 'GridLock Stability & Dependency Audit', link: '/docs/developer/stability-audit/'},
                {label: 'GridLock Qt6 UX & UI Audit (v0.15.0-stability-run)', link: '/docs/developer/ui-audit/'},
              ],
            },
            {
              label: 'Agent & Repo Context',
              collapsed: true,
              items: [
                {label: 'GridLock Agent Instructions', link: '/docs/developer/project/agent/'},
                {label: 'GridLock Gemini Agent Instructions', link: '/docs/developer/project/gemini/'},
                {label: 'GridLock MPI Debugger - Agent Context & Rules', link: '/docs/developer/project/agents/'},
              ],
            },
          ],
        },
        {
          label: 'Project & Governance',
          collapsed: true,
          items: [
            {label: 'Changelog', link: '/docs/user/project/changelog/'},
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
