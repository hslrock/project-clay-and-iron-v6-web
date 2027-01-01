import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: process.env.SINGLEFILE ? [viteSingleFile()] : [],
  base: './',
  build: {
    outDir: process.env.SINGLEFILE ? 'dist-single' : 'dist',
    target: 'es2022',
  },
});
