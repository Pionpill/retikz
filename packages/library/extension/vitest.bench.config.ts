import { defineConfig } from 'vitest/config';

import { BenchmarkReporter } from '../../../scripts/benchmarks/reporter';

export default defineConfig({
  define: { __DEV__: false },
  test: {
    environment: 'node',
    include: [],
    benchmark: { include: ['benchmarks/**/*.bench.ts'], retainSamples: true },
    reporters: [
      'verbose',
      new BenchmarkReporter({
        title: 'Extension 单次绘图操作耗时',
        dimensionLabels: ['能力', '操作', '规模'],
        sourceDirectory: 'src',
        sourceDependencies: ['../../kernel/math/src', '../../kernel/core/src', '../../kernel/foundation/src'],
        artifact: 'vite-source',
        configFiles: ['vitest.bench.config.ts'],
        budgets: scenario => {
          const ribbon = scenario.dimensions?.[0] === 'Ribbon';
          return {
            kind: 'workload',
            metric: 'p50',
            warningMs: ribbon ? 1 : 0.1,
            errorMs: ribbon ? 3 : 0.5,
            rationale: ribbon
              ? '消费假设：交互中绘制 4 条 Ribbon，共分配 4ms，超过 12ms 将挤占渲染时间。'
              : '消费假设：同帧约 20 个轻量操作，共分配 2ms，超过 10ms 会挤占其余编译和绘制时间。',
          };
        },
      }),
    ],
  },
});
