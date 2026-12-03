import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * ランディングページ（lp/）を dist/lp/ にそのままコピーする。
 * GitHub Pages には dist だけが公開されるので、これがないと /lp/ が 404 になる。
 */
function copyLandingPage(): Plugin {
  let outDir = 'dist';
  return {
    name: 'copy-landing-page',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      cpSync(resolve(__dirname, 'lp'), resolve(outDir, 'lp'), { recursive: true });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [copyLandingPage()],
  // セーブはアドレスごとにブラウザへ保存されるので、ポートを変えない（使用中なら起動しない）
  server: { port: 5173, strictPort: true },
});
