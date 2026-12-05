import type { Lang } from '@/i18n';

export type PathBindTargetsCopy = {
  entry: readonly [string, string];
  hitTargets: readonly [string, string];
  bindGroup: string;
  rel: readonly [string, string];
  resolve: readonly [string, string];
  index: readonly [string, string];
  defer: readonly [string, string];
  output: readonly [string, string];
};

export const pathBindTargetsI18n: Record<Lang, PathBindTargetsCopy> = {
  zh: {
    entry: ['bindPathTargets', 'res · ctx · prepared?'],
    hitTargets: ['命中 prepared.targets', 'restorePathStepTargets 回写步骤'],
    bindGroup: 'bindPathStepTargets 逐步骤扫描',
    rel: ['相对目标展开', 'relative 守基准 · Accumulate 推进'],
    resolve: ['bindTarget 查表', 'targetResolver → point · refPoint'],
    index: ['编码路径写 Map', 'encodePropertyPath → targets'],
    defer: ['deferRelative 边界', '遇 axis-line / smooth 后留给下游游标展开'],
    output: ['BoundPathResolution', 'canon.children + targets'],
  },
  en: {
    entry: ['bindPathTargets', 'res · ctx · prepared?'],
    hitTargets: ['prepared.targets hit', 'restorePathStepTargets replay'],
    bindGroup: 'bindPathStepTargets step scan',
    rel: ['Expand relative', 'relative holds · Accumulate advances'],
    resolve: ['bindTarget lookup', 'targetResolver → point · refPoint'],
    index: ['Encode path key', 'encodePropertyPath → targets'],
    defer: ['deferRelative gate', 'After axis-line / smooth, defer to cursor'],
    output: ['BoundPathResolution', 'canon.children + targets'],
  },
};
