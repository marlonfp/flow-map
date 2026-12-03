import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  clean: true,
  external: ['react', 'react-dom', 'leaflet', 'lucide-react'],
  injectStyle: false,
  onSuccess: 'echo "Build completed successfully!"',
  esbuildOptions(options) {
    options.banner = {
      js: '"use client";',
    }
  },
  outExtension({ format }) {
    return {
      js: format === 'esm' ? '.mjs' : '.cjs',
    }
  },
})