import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import type { ViteUserConfig as UserConfig } from 'vitest/config';

import { createRetikzDevPlugin } from '../../../config/vite/dev-plugin';
import { createBenchmarkProjects } from '../../../scripts/benchmarks/projects';
import { BenchmarkReporter } from '../../../scripts/benchmarks/reporter';
import { sceneBenchmarkFiles } from '../_benchmarks/scene-scales';
import { resolveVanillaBudget } from './benchmarks/_budgets';
import { formatIntegrationPhases } from './benchmarks/_phase-report';
import { integrationTimingPlugin } from './benchmarks/_timing-plugin';

/** Node 与浏览器使用同一套源码指纹、采样与报告格式，但单独发现用例 */
export const benchmarkConfig = (title: string, include: Array<string>, plugin: Plugin): UserConfig => ({
  plugins: [createRetikzDevPlugin(), plugin],
  test: {
    fileParallelism: false,
    maxWorkers: 1,
    include: [],
    benchmark: { include, retainSamples: true },
    reporters: [
      'verbose',
      new BenchmarkReporter({
        title,
        artifact: 'vite-source',
        dimensionLabels: ['操作', '输入/变化', '规模'],
        budgets: resolveVanillaBudget,
        appendix: formatIntegrationPhases,
        sourceDirectory: 'src',
        sourceDependencies: ['../core/src', '../reconciler/src', '../render/src', '../foundation/src', '../math/src'],
        configFiles: [
          ...sceneBenchmarkFiles,
          'vitest.bench.config.ts',
          'vitest.browser.bench.config.ts',
          'package.json',
        ],
      }),
    ],
  },
});

// 每个耗时/分配阶段只让 SSR 项目的 Vite 实例注入计时探针；默认整包运行也不污染共享测量
const nodeConfig = benchmarkConfig('Vanilla 包内与 SSR 性能（Node 源码）', [], {
  name: 'vanilla-node-benchmark-suites',
  config(config) {
    if (!config.test?.projects) return;
    config.test.projects = config.test.projects.flatMap(phase => {
      if (typeof phase !== 'object' || !('test' in phase) || !phase.test) return [phase];
      const benchmark = phase.test.benchmark;
      return [
        {
          ...phase,
          test: {
            ...phase.test,
            benchmark: { ...benchmark, include: ['benchmarks/{scene,normalize,runtime}/*.bench.ts'] },
          },
        },
        {
          ...phase,
          plugins: [integrationTimingPlugin()],
          test: {
            ...phase.test,
            name: phase.test.name + '-ssr',
            benchmark: { ...benchmark, include: ['benchmarks/integration/*svg-string.bench.ts'] },
          },
        },
      ];
    });
  },
});
export default defineConfig({ ...nodeConfig, test: { ...nodeConfig.test, projects: createBenchmarkProjects(false) } });
