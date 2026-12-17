import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const isSingle = process.env.BUILD_SINGLE === '1';

function singleFileHeadCleanupPlugin(): Plugin {
  return {
    name: 'cutcraft-singlefile-head-cleanup',
    transformIndexHtml(html) {
      if (!isSingle) return html;
      const favPath = path.resolve(__dirname, 'public/icons/favicon-64.png');
      const touchPath = path.resolve(__dirname, 'public/icons/apple-touch-icon.png');
      const favB64 = fs.existsSync(favPath) ? fs.readFileSync(favPath).toString('base64') : '';
      const touchB64 = fs.existsSync(touchPath) ? fs.readFileSync(touchPath).toString('base64') : '';
      let out = html.replace(/\s*<link rel="manifest" href="\.\/manifest\.webmanifest" \/>/, '');
      if (favB64) {
        out = out.replace('./icons/favicon-64.png', `data:image/png;base64,${favB64}`);
      }
      if (touchB64) {
        out = out.replace('./icons/apple-touch-icon.png', `data:image/png;base64,${touchB64}`);
      }
      return out;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: isSingle
    ? [
        singleFileHeadCleanupPlugin(),
        viteSingleFile({
          removeViteModuleLoader: false,
        }),
      ]
    : [],
  define: {
    __SINGLE_FILE_BUILD__: JSON.stringify(isSingle),
  },
  publicDir: isSingle ? false : 'public',
  build: {
    outDir: isSingle ? 'dist-single' : 'dist-pwa',
    emptyOutDir: true,
    target: 'es2022',
    assetsInlineLimit: isSingle ? 100_000_000 : 16384,
    cssCodeSplit: !isSingle,
    rollupOptions: isSingle
      ? {}
      : {
          output: {
            manualChunks: {
              muxer: ['mp4-muxer'],
            },
          },
        },
  },
});
