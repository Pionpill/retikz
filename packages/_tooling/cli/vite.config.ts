import { defineRetikzLibraryConfig } from '../../../config/vite/library-config';
import pkg from './package.json' with { type: 'json' };
export default defineRetikzLibraryConfig({
  packageRoot: import.meta.dirname,
  manifest: pkg,
  entry: ['src/index.ts', 'src/run.ts'],
  plugins: [
    {
      name: 'retikz-cli-node',
      enforce: 'pre',
      resolveId(id) {
        if (id.startsWith('node:')) return { id, external: true };
      },
      config: () => ({ build: { rolldownOptions: { platform: 'node' } } }),
    },
  ],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
