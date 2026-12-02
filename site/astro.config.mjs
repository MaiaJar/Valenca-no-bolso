// @ts-check
import { defineConfig } from 'astro/config';

// GitHub Pages serves the project at https://<user>.github.io/<repo>/.
// SITE_URL / BASE_PATH can be overridden (custom domain later, local previews).
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://maiajar.github.io',
  base: process.env.BASE_PATH ?? '/valenca-no-bolso',
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory' },
});
