import type { Lang } from '@/i18n';

/** 多边形内容外接与轮廓消费流程图的双语文案 */
export type PolygonNodeFlowCopy = Readonly<{
  innerBox: readonly [string, string];
  fit: readonly [string, string];
  shapeParams: readonly [string, string];
  contour: readonly [string, string];
  rounding: readonly [string, string];
  scenePath: readonly [string, string];
  boundaryHit: readonly [string, string];
  emit: string;
  intersect: string;
}>;

export const polygonNodeFlowI18n: Record<Lang, PolygonNodeFlowCopy> = {
  zh: {
    innerBox: ['内容内框', '文字测量 + padding'],
    fit: ['计算外接半径', '完整包住内框'],
    shapeParams: ['sides / rotate', 'diamond 归一为 4 边'],
    contour: ['生成多边形轮廓', '顶点环与圆角倒角'],
    rounding: ['cornerRadius', '逐角夹紧倒角'],
    scenePath: ['Scene Path', '可见多边形图元'],
    boundaryHit: ['边界交点', '沿轮廓或圆角弧落点'],
    emit: '绘制',
    intersect: '求交',
  },
  en: {
    innerBox: ['Inner content box', 'text metrics + padding'],
    fit: ['Fit circumradius', 'contain inner box'],
    shapeParams: ['sides / rotate', 'diamond → 4 sides'],
    contour: ['Build contour', 'vertex ring & fillets'],
    rounding: ['cornerRadius', 'clamped per vertex'],
    scenePath: ['Scene Path', 'visible polygon primitive'],
    boundaryHit: ['Boundary hit', 'contour & arc hit'],
    emit: 'emit',
    intersect: 'intersect',
  },
};
