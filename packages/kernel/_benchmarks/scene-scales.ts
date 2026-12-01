import type { BenchmarkBudget } from '../../../scripts/benchmarks/types';

/** 整图规模按主体数计；限次档不预热，也不额外执行分配采样 */
export const sceneScales: ReadonlyArray<{ count: number; sampleLimit?: 1 | 10 }> = [
  { count: 100 },
  { count: 1000 },
  { count: 10_000, sampleLimit: 10 },
  { count: 100_000, sampleLimit: 1 },
];

/** 沿用整图响应的消费预算，以节点、路径或容器中的主要受测实体数分档 */
export const sceneFrameBudget = (count: number): BenchmarkBudget => {
  if (!Number.isInteger(count) || count < 1) throw new Error('Missing primary scene size: ' + count);
  const [warningMs, errorMs] =
    count <= 100 ? [8, 16.6] : count <= 500 ? [25, 50] : count <= 1000 ? [50, 100] : [200, 500];
  return {
    kind: 'workload',
    metric: 'p50',
    warningMs,
    errorMs,
    blocking: false,
    rationale:
      '整图响应目标按主体数分档：百级争取一帧内完成，中型允许跨帧，千级目标百毫秒内完成，万级大图以半秒为错误线；各入口同档，不按实测耗时倒推',
  };
};

/** 局部批次按背景规模分档，不套用整份声明替换的预算 */
export const sceneBatchBudget = (count: number): BenchmarkBudget => {
  const [warningMs, errorMs] = count <= 100 ? [8, 16.6] : count <= 1000 ? [16.6, 33.3] : [33.3, 50];
  return {
    metric: 'p50',
    kind: 'workload',
    warningMs,
    errorMs,
    rationale:
      '局部交互按场景主体数规划：百级争取一帧内完成，千级以两帧为错误线，更大规模以三帧为错误线；不沿用整图预算',
  };
};

/** 报告的 id 以前置文件名区分专项；跨包整图只根据同构的场景键和规模选预算 */
export const isSceneLifecycle = (id: string) => id.split(' > ').at(-1)?.startsWith('scene/') === true;
export const sceneLifecycleBudget = (id: string): BenchmarkBudget | undefined => {
  const [, phase, , scale] = id.split(' > ').at(-1)!.split('/');
  if (id.endsWith('/single')) return undefined;
  return phase === 'update-batch' ? sceneBatchBudget(Number(scale)) : sceneFrameBudget(Number(scale));
};

/** 共享用例位于发布包之外，必须显式计入各包报告的 fixtureHash */
export const sceneBenchmarkFiles = [
  '../_benchmarks/scene-scales.ts',
  '../_benchmarks/scene-options.ts',
  '../_benchmarks/scenes.ts',
  '../_benchmarks/scene-edits.ts',
  '../_benchmarks/scene-lifecycle.ts',
  '../reconciler/benchmarks/reconcile/_workload.ts',
];
