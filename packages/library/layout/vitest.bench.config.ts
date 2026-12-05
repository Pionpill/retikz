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
        title: 'Layout 容器排版与首次编译',
        dimensionLabels: ['入口', '负载', '规模'],
        artifact: 'vite-source',
        sourceDirectory: 'src',
        configFiles: ['vitest.bench.config.ts'],
        budgets: scenario => {
          const mount = scenario.id.includes('N1/');
          return {
            kind: 'workload',
            metric: 'p50',
            warningMs: mount ? 16.6 : 2,
            errorMs: mount ? 50 : 8,
            rationale: mount
              ? '假设首次同步编译超过一帧需关注，超过三帧不可接受；不含绘制。'
              : '假设一次交互需完成多个容器，单容器预留 2ms，超过半帧不可接受。',
          };
        },
      }),
    ],
  },
});
