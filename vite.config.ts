import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Mirrors any user-dropped photos from root `images/` into `dist/images/` on build
 * and serves them at `/images/` during `vite dev`, overriding `public/images/` cleanly.
 */
function rootImagesOverlayPlugin(): Plugin {
  const rootImagesDir = path.resolve(__dirname, 'images');
  return {
    name: 'root-images-overlay',
    configureServer(server) {
      server.middlewares.use('/images', (req, res, next) => {
        const clean = (req.url || '').split('?')[0].replace(/^\/+/, '');
        if (!clean) return next();
        const candidate = path.join(rootImagesDir, clean);
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const ext = path.extname(candidate).toLowerCase();
          const mime =
            ext === '.png'
              ? 'image/png'
              : ext === '.webp'
              ? 'image/webp'
              : 'image/jpeg';
          res.setHeader('Content-Type', mime);
          fs.createReadStream(candidate).pipe(res);
          return;
        }
        next();
      });
    },
    closeBundle() {
      if (!fs.existsSync(rootImagesDir)) return;
      const distImagesDir = path.resolve(__dirname, 'dist', 'images');
      fs.mkdirSync(distImagesDir, { recursive: true });
      for (const file of fs.readdirSync(rootImagesDir)) {
        if (!/\.(jpe?g|png|webp|avif)$/i.test(file)) continue;
        fs.copyFileSync(
          path.join(rootImagesDir, file),
          path.join(distImagesDir, file)
        );
      }
    },
  };
}

// Portable relative base ("./") so the exact same dist/ bundle deploys cleanly
// to GitHub Pages (https://<user>.github.io/<repo>/), Codeberg Pages
// (https://<user>.codeberg.page/<repo>/), custom domains, and local previews.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), rootImagesOverlayPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
