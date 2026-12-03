import { defineConfig } from 'vitest/config';

import { createRetikzDevPlugin } from '../../../config/vite/dev-plugin';
import { BenchmarkReporter } from '../../../scripts/benchmarks/reporter';
import { resolveDataBudget } from './benchmarks/_budgets';

export default defineConfig({
  plugins: [createRetikzDevPlugin()],
  test: {
    environment: 'node',
    pool: 'threads',
    maxWorkers: 1,
    fileParallelism: false,
    include: [],
    benchmark: { include: ['benchmarks/**/*.bench.ts'], retainSamples: true },
    reporters: [
      'verbose',
      new BenchmarkReporter({
        title: 'Data 同步性能基准（工作区源码）',
        artifact: 'vite-source',
        dimensionLabels: ['模块', '操作与输入条件', '规模'],
        sourceDirectory: 'src',
        sourceDependencies: ['../../kernel/foundation/src', '../../kernel/math/src'],
        configFiles: [
          'vitest.bench.config.ts',
          'package.json',
          '../../../config/vite/dev-plugin.ts',
          '../../../pnpm-lock.yaml',
        ],
        budgets: resolveDataBudget,
        baselinePath: process.env.RETIKZ_DATA_BENCH_BASELINE,
        runnerId: process.env.RETIKZ_DATA_BENCH_RUNNER_ID,
      }),
    ],
  },
});
