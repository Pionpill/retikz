import type { Lang } from '@/i18n';

export type PathStrokeBodyEmitCopy = {
  entry: readonly [string, string];
  hitBodyL: readonly [string, string];
  bodyGroup: string;
  contact: readonly [string, string];
  split: readonly [string, string];
  protectedRange: readonly [string, string];
  bodyOut: readonly [string, string];
  hitBodyE: readonly [string, string];
  emitGroup: string;
  arrowsBody: readonly [string, string];
  marksLabels: readonly [string, string];
  lazyPaint: readonly [string, string];
  output: readonly [string, string];
};

export const pathStrokeBodyEmitI18n: Record<Lang, PathStrokeBodyEmitCopy> = {
  zh: {
    entry: ['geometry + 装饰', 'endpointSource · interruptions'],
    hitBodyL: ['命中 layout.body', '跳过退缩与断线切分'],
    bodyGroup: 'lowerStrokeBody 主线裁切',
    contact: ['calculateStrokeEndpointContact', '计算首尾箭头退缩量'],
    split: ['保形切分可见子段', 'continuous 或 interrupted 片段'],
    protectedRange: ['protectedRanges 保护区', 'shrink·w + w/2 防止断口侵入箭头'],
    bodyOut: ['LoweredStrokeBody', 'contacts · commands | fragments'],
    hitBodyE: ['命中 emit.body', '跳过箭头求值与主线图元'],
    emitGroup: 'emitStrokePath 三路绘制',
    arrowsBody: ['arrows + body 图元', '端点箭头合入连续或断口主线'],
    marksLabels: ['marks + labels 并行', '三路图元汇总与极值扫描'],
    lazyPaint: ['延迟 appearanceOf()', '仅重算时触发 registerPaint'],
    output: ['wrapPathPrimitiveOutput', 'boundsPoints · 变换 · 元数据'],
  },
  en: {
    entry: ['geometry + decorations', 'endpointSource · interruptions'],
    hitBodyL: ['layout.body hit', 'Skip pullbacks & splitting'],
    bodyGroup: 'lowerStrokeBody body trim',
    contact: ['calculateStrokeEndpointContact', 'Compute start/end arrow pullbacks'],
    split: ['Parametric visible split', 'continuous or interrupted fragments'],
    protectedRange: ['protectedRanges guard', 'shrink·w + w/2 shields arrow tips'],
    bodyOut: ['LoweredStrokeBody', 'contacts · commands | fragments'],
    hitBodyE: ['emit.body hit', 'Skip arrow eval & body emit'],
    emitGroup: 'emitStrokePath 3-lane emit',
    arrowsBody: ['arrows + body primitives', 'Merge tips into body or fragments'],
    marksLabels: ['marks + labels lanes', 'Collect primitives & mark bounds'],
    lazyPaint: ['Lazy appearanceOf()', 'Call registerPaint only on miss'],
    output: ['wrapPathPrimitiveOutput', 'boundsPoints · transforms · meta'],
  },
};
