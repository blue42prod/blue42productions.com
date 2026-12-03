import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';
import sitemap from '@astrojs/sitemap';
export default defineConfig({ site: 'https://blue42productions.com', adapter: netlify(), integrations: [sitemap({ filter: (p) => !p.includes('/admin/') })] });
