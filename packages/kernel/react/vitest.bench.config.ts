import { defineConfig } from 'vitest/config';

import { createRetikzDevPlugin } from '../../../config/vite/dev-plugin';
import { BenchmarkReporter } from '../../../scripts/benchmarks/reporter';
import {
  isSceneLifecycle,
  sceneBatchBudget,
  sceneBenchmarkFiles,
  sceneLifecycleBudget,
} from '../_benchmarks/scene-scales';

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
        title: 'JSX 转换与 React 无宿主整图首屏、更新',
        artifact: 'vite-source',
        dimensionLabels: ['操作', '输入形态', '规模'],
        sourceDirectory: 'src',
        sourceDependencies: [
          '../vanilla/src',
          '../reconciler/src',
          '../core/src',
          '../math/src',
          '../foundation/src',
          '../render/src',
        ],
        configFiles: ['vitest.bench.config.ts', 'package.json', ...sceneBenchmarkFiles],
        budgets: scenario => {
          if (scenario.id.endsWith('/reference') || scenario.id.endsWith('/single')) return undefined;
          if (isSceneLifecycle(scenario.id)) return sceneLifecycleBudget(scenario.id);
          const [family, phase, scale] = scenario.id.split(' > ').at(-1)!.split('/');
          if (family === 'element-batch') {
            const count = Number(scale);
            if (phase === 'update') return sceneBatchBudget(count);
            return {
              kind: 'workload',
              metric: 'p50',
              warningMs: count <= 100 ? 1 : 4,
              errorMs: count <= 100 ? 2 : 8,
              rationale: '百级/千级声明的补丁推导分别预留 1–2ms / 4–8ms，更新链路还需转换 JSX、归一化与提交',
            };
          }
          return {
            kind: 'workload',
            metric: 'p50',
            warningMs: 2,
            errorMs: 4,
            blocking: false,
            rationale: '规划假设：常规场景在一次交互帧内为 JSX 输入转换预留 2–4ms，编译和绘制另计；4096 档仅作规模参考',
          };
        },
      }),
    ],
  },
});
