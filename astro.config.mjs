import react from '@astrojs/react';
import {defineConfig} from 'astro/config';

export default defineConfig({
  site: 'https://hpcdebug.com',
  output: 'static',
  integrations: [react()],
  devToolbar: {enabled: false},
});
