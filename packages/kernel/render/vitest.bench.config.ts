import { defineConfig } from 'vitest/config';
import type { ViteUserConfig } from 'vitest/config';

import { createRetikzDevPlugin } from '../../../config/vite/dev-plugin';
import { BenchmarkReporter } from '../../../scripts/benchmarks/reporter';
import type { BenchmarkScenario, BenchmarkBudget } from '../../../scripts/benchmarks/types';
import { compareBackends } from './benchmarks/_comparison';

/** P50 消费预算：空提交与命中不随背景规模放宽，万级仅报告 */
const budget = ({ dimensions = [] }: BenchmarkScenario): BenchmarkBudget | undefined => {
  const [, mode, , change, size] = dimensions;
  if (size === '10000') return undefined;
  const small = Number(size) <= 100;
  const [warningMs, errorMs] =
    change === '空提交' || change === '命中'
      ? [1, 4]
      : mode === '更新'
        ? small
          ? [4, 8]
          : [8, 16.6]
        : small
          ? [4, 8]
          : [25, 50];
  return {
    kind: 'workload',
    metric: 'p50',
    warningMs,
    errorMs,
    rationale: '按一次同步渲染所占交互时间预分配；同规模两后端使用相同预算',
  };
};
/** Node 专项与浏览器矩阵复用报告协议，不比较不同宿主的绝对值 */
export const renderBenchConfig = (env: string, include: Array<string>): ViteUserConfig => ({
  plugins: [createRetikzDevPlugin()],
  test: {
    include: [],
    fileParallelism: false,
    maxWorkers: 1,
    benchmark: { include, retainSamples: true },
    reporters: [
      'verbose',
      new BenchmarkReporter({
        title: 'Render 渲染性能（' + env + '）',
        artifact: 'vite-source',
        sourceDirectory: 'src',
        sourceDependencies: ['../foundation/src', '../math/src', '../core/src', '../reconciler/src'],
        configFiles: [
          'vitest.bench.config.ts',
          'vitest.browser.bench.config.ts',
          'package.json',
          '../reconciler/benchmarks/reconcile/_workload.ts',
        ],
        dimensionLabels: ['后端', '模式', '场景', '变化', '主体数'],
        budgets: budget,
        appendix: compareBackends,
      }),
    ],
  },
});
export default defineConfig(renderBenchConfig('Node 源码', ['benchmarks/svg/string.bench.ts']));
