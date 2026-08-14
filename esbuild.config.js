import { build } from 'esbuild';

await build({
  entryPoints: ['src/cli.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  outfile: 'dist/index.js',
  format: 'esm',
  minify: false, // set false for easier debugging during MVP validation
  sourcemap: true,
  banner: {
    js: "#!/usr/bin/env node\nimport { createRequire } from 'module'; const require = createRequire(import.meta.url);"
  },
  external: [
    'canvas',
    'fsevents'
  ],
  alias: {
    'react-devtools-core': './src/utils/shim.ts'
  },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});
