import { playwright } from '@vitest/browser-playwright';
import { defineConfig, mergeConfig } from 'vitest/config';

import { renderBenchConfig } from './vitest.bench.config';

export default defineConfig(
  mergeConfig(renderBenchConfig('Chromium 源码，DPR 1', ['benchmarks/{svg,canvas}/{full,update,hit}.bench.ts']), {
    test: {
      browser: {
        enabled: true,
        headless: true,
        screenshotFailures: false,
        provider: playwright({ contextOptions: { deviceScaleFactor: 1 } }),
        instances: [{ browser: 'chromium' }],
      },
    },
  }),
);
