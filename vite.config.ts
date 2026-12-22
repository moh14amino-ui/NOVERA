import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  const buildTarget = process.env.BUILD_TARGET;
  const isStoreOnly = buildTarget === 'store';
  const isSellerOnly = buildTarget === 'seller';

  const outDir = isStoreOnly
    ? 'dist-store'
    : isSellerOnly
      ? 'dist-seller'
      : 'dist';

  const rollupInput: Record<string, string> = isStoreOnly
    ? { main: path.resolve(__dirname, 'index.html') }
    : isSellerOnly
      ? { seller: path.resolve(__dirname, 'seller.html') }
      : {
          main: path.resolve(__dirname, 'index.html'),
          seller: path.resolve(__dirname, 'seller.html'),
        };

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'separate-seller-dev-route',
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            const urlPath = (req.url || '').split('?')[0];
            if (urlPath === '/seller' || urlPath === '/seller/') {
              req.url = '/seller.html';
            }
            next();
          });
        },
      },
      // Copies src/assets into build output and sets up standalone seller HTML routes.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, outDir);
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }

          const builtSellerHtml = path.resolve(distDir, 'seller.html');
          if (fs.existsSync(builtSellerHtml)) {
            if (isSellerOnly) {
              // Standalone seller deploy: serve seller.html as index.html at root
              fs.renameSync(builtSellerHtml, path.resolve(distDir, 'index.html'));
            } else {
              // Combined deploy: allow /seller and /seller/ as well as /seller.html
              const sellerFolder = path.resolve(distDir, 'seller');
              fs.mkdirSync(sellerFolder, { recursive: true });
              fs.copyFileSync(builtSellerHtml, path.resolve(sellerFolder, 'index.html'));
            }
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    build: {
      outDir,
      rollupOptions: {
        input: rollupInput,
      },
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
