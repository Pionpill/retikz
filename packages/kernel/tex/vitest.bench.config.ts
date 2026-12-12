import { defineConfig } from 'vitest/config';

import { createRetikzDevPlugin } from '../../../config/vite/dev-plugin';
import { BenchmarkReporter } from '../../../scripts/benchmarks/reporter';
import type { BenchmarkBudget, BenchmarkScenario } from '../../../scripts/benchmarks/types';

const budgets = ({ id }: BenchmarkScenario): BenchmarkBudget => {
  const [operation, variant] = id.split(' > ').at(-1)!.split('/');
  const budget = (warningMs: number, errorMs: number, rationale: string): BenchmarkBudget => ({
    kind: 'workload',
    metric: 'p50',
    warningMs,
    errorMs,
    rationale,
  });
  switch (operation) {
    case 'startup':
      return variant === 'cold'
        ? budget(100, 200, '首次按需加载基础数学引擎，以 200ms 可感知等待为错误线，不含进程启动')
        : budget(4, 8, '已加载时重建引擎，至多占用约半帧');
    case 'convert':
    case 'glyphs':
      return budget(1, 2, '单公式同步转换或字形展开，各预留完整降解预算的一半');
    case 'miss':
      return budget(2, 4, '交互中新增两条公式，合计至多约半帧，余量留给布局和绘制');
    case 'hit':
      return budget(0.01, 0.05, '一帧复用百条公式，缓存读取合计目标 1ms、上限 5ms');
    default:
      throw new Error('未定义 TeX 基准预算：' + id);
  }
};

export default defineConfig({
  plugins: [createRetikzDevPlugin()],
  test: {
    environment: 'node',
    fileParallelism: false,
    include: [],
    benchmark: { include: ['benchmarks/**/*.bench.ts'], retainSamples: true },
    reporters: [
      'verbose',
      new BenchmarkReporter({
        title: 'TeX 引擎初始化、公式转换与字形降解（Node 源码）',
        artifact: 'vite-source',
        dimensionLabels: ['操作', '输入形态', '规模'],
        sourceDirectory: 'src',
        sourceDependencies: ['../foundation/src', '../math/src'],
        configFiles: ['vitest.bench.config.ts', 'package.json', '../../../config/vite/dev-plugin.ts'],
        budgets,
      }),
    ],
  },
});
