import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

/**
 * Copy the gallery files to dist/ after the build.
 *
 * The photo workflow writes these files to the repository root. Vite must not
 * process them: there are hundreds of megabytes, and their names must not
 * change. The dev server reads them directly from the root.
 */
function copyGallery(): Plugin {
  let outDir = 'dist';
  return {
    name: 'copy-gallery',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      for (const name of ['images', 'images.json', 'og-image.jpg']) {
        cpSync(`${root}${name}`, `${root}${outDir}/${name}`, { recursive: true });
      }
    },
  };
}

export default defineConfig({
  // Relative paths work on GitHub Pages, where the site is in a subfolder.
  base: './',
  publicDir: false,
  plugins: [react(), copyGallery()],
  resolve: { alias: { '@': `${root}src` } },
  server: { watch: { ignored: ['**/images/**'] } },
});
