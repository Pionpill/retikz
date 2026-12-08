import { defineConfig } from 'vitest/config';

import baseConfig from '../vite.config';

export default defineConfig(async env => {
  const resolved = typeof baseConfig === 'function' ? await baseConfig(env) : baseConfig;
  return {
    ...resolved,
    test: {
      ...resolved.test,
      include: ['scripts/check-doc-controls.test.ts'],
      testTimeout: 15_000,
    },
  };
});
