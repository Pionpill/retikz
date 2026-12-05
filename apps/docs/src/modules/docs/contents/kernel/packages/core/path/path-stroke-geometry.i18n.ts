import type { Lang } from '@/i18n';

export type PathStrokeGeometryCopy = {
  entry: readonly [string, string];
  hitGeom: readonly [string, string];
  lowerGroup: string;
  cursor: readonly [string, string];
  round: readonly [string, string];
  clipGuard: readonly [string, string];
  geomOut: readonly [string, string];
  skipMetrics: readonly [string, string];
  metricsGroup: string;
  metrics: readonly [string, string];
  positions: readonly [string, string];
  origMetrics: readonly [string, string];
  output: readonly [string, string];
};

export const pathStrokeGeometryI18n: Record<Lang, PathStrokeGeometryCopy> = {
  zh: {
    entry: ['layoutStrokePath', 'res · ctx · prepared?'],
    hitGeom: ['命中 prepared.geometry', '含 null · 跳过降级与圆角'],
    lowerGroup: 'lowerStrokePathGeometry',
    cursor: ['游标降级与裁剪', 'StrokeCursor · 连接面 · 折线裁切'],
    round: ['applyRoundedCorners', '保留 original / effective 与 spans'],
    clipGuard: ['endpointSource', '记录首尾自动求交来源'],
    geomOut: ['geometry', '双命令缓冲 · boundsPoints'],
    skipMetrics: ['needsMetrics === false', '纯连线跳过弧长与定位模型'],
    metricsGroup: '按需弧长与定位模型',
    metrics: ['createStrokePathGeometry', '弧长累加采样模型'],
    positions: ['createStrokePositionModel', 'original / effective 双索引'],
    origMetrics: ['prepared.originalMetrics', '仅圆角变化时保留原始度量'],
    output: ['装饰与主线输入', 'geometry · metrics? · positions?'],
  },
  en: {
    entry: ['layoutStrokePath', 'res · ctx · prepared?'],
    hitGeom: ['prepared.geometry hit', 'Incl. null · skip lower & round'],
    lowerGroup: 'lowerStrokePathGeometry',
    cursor: ['Cursor lower & clip', 'StrokeCursor · boundary · polyline clip'],
    round: ['applyRoundedCorners', 'Keep original / effective & spans'],
    clipGuard: ['endpointSource', 'Record auto boundary endpoints'],
    geomOut: ['geometry', 'Dual buffers · boundsPoints'],
    skipMetrics: ['needsMetrics === false', 'Plain strokes skip arc-length'],
    metricsGroup: 'Lazy metrics & positions',
    metrics: ['createStrokePathGeometry', 'Arc-length sampling model'],
    positions: ['createStrokePositionModel', 'original / effective index'],
    origMetrics: ['prepared.originalMetrics', 'Reuse original metrics on rounding'],
    output: ['Decoration & body input', 'geometry · metrics? · positions?'],
  },
};
