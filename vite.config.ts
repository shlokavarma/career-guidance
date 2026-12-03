import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';

export default defineConfig(({mode}) => {
  const isPreview = mode === 'preview' || process.env.VITE_PREVIEW_MODE === 'true';

  return {
    plugins: [
      react(),
      tailwindcss(),
      ...(isPreview
        ? [viteSingleFile()]
        : [
            // Copies src/assets into dist/ so root-relative URLs still resolve
            // in production builds.
            {
              name: 'copy-unbundled-src-assets',
              apply: 'build' as const,
              closeBundle(error?: Error): void {
                if (error) {
                  return;
                }
                const distDir = path.resolve(import.meta.dirname, 'dist');
                const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
                const distAssets = path.resolve(distDir, 'src/assets');
                if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
                  fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
                }
              },
            },
          ]),
    ],
    define: {
      'import.meta.env.VITE_PREVIEW_MODE': JSON.stringify(isPreview ? 'true' : 'false'),
    },
    build: {
      outDir: isPreview ? 'dist-preview' : 'dist',
      emptyOutDir: true,
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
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
