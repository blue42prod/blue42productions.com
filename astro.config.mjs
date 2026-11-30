import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
export default defineConfig({ site: 'https://blue42productions.com', integrations: [sitemap({ filter: (p) => !p.includes('/admin/') })] });
