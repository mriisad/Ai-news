import { generateOg } from './scripts/generate-og.mjs';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

/**
 * Canonical origin for RSS, sitemap, and Open Graph URLs.
 * On Vercel, the production domain is used unless SITE is set.
 */
function resolveSite() {
  const raw =
    process.env.SITE ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:4321');
  return raw.replace(/\/$/, '');
}

export default defineConfig({
  site: resolveSite(),
  output: 'static',
  trailingSlash: 'never',
  build: {
    // Each page is a directory index so /about and /posts/YYYY-MM-DD exist
    // without a .html suffix. vercel.json keeps those URLs slash-free.
    format: 'directory',
  },
  integrations: [
    {
      name: 'og-images',
      hooks: {
        'astro:config:setup': async () => {
          await generateOg();
        },
      },
    },
    sitemap(),
  ],
});
