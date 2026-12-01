import { defineRetikzLibraryConfig } from '../../../config/vite/library-config';
import pkg from './package.json' with { type: 'json' };

export default defineRetikzLibraryConfig({
  packageRoot: __dirname,
  manifest: pkg,
  entry: [
    'src/svg/index.ts',
    'src/canvas/index.ts',
    'src/canvas/dom/index.ts',
    'src/canvas/node/index.ts',
    'src/hydration/index.ts',
    'src/animation/index.ts',
    'src/runtime/index.ts',
  ],
  test: {
    environment: 'node',
    fsModuleCache: true,
    include: ['tests/**/*.test.{ts,tsx}'],
    pool: 'forks',
  },
});
