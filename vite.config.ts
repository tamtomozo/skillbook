import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // セーブはアドレスごとにブラウザへ保存されるので、ポートを変えない（使用中なら起動しない）
  server: { port: 5173, strictPort: true },
});
