import react from '@vitejs/plugin-react';

import { defineRetikzLibraryConfig } from '../../../config/vite/library-config';
import pkg from './package.json' with { type: 'json' };

export default defineRetikzLibraryConfig({
  packageRoot: __dirname,
  manifest: pkg,
  entry: [
    'src/index.ts',
    'src/shape/index.ts',
    'src/presentation/index.ts',
    'src/collection/index.ts',
    'src/block/index.tsx',
  ],
  plugins: [react()],
  test: {
    environment: 'node',
    fsModuleCache: true,
    include: ['tests/**/*.test.{ts,tsx}'],
    pool: 'threads',
  },
});
