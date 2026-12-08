import type { Lang } from '@/i18n';

/** 矩形节点边界流程图的双语文案 */
export type RectangleNodeBoundaryCopy = Readonly<{
  innerBox: readonly [string, string];
  rectShape: readonly [string, string];
  cornerRadius: readonly [string, string];
  visibleOutline: readonly [string, string];
  connectionGeometry: readonly [string, string];
  emit: string;
  resolve: string;
}>;

export const rectangleNodeBoundaryI18n: Record<Lang, RectangleNodeBoundaryCopy> = {
  zh: {
    innerBox: ['内容内框', '文字测量 + padding'],
    rectShape: ['rectangle shape', '直接包住内容内框'],
    cornerRadius: ['cornerRadius', '可选圆角参数'],
    visibleOutline: ['可见矩形轮廓', '输出 Scene 图元'],
    connectionGeometry: ['连接几何', '方位锚点与圆弧求交'],
    emit: '绘制',
    resolve: '求交',
  },
  en: {
    innerBox: ['Inner content box', 'text metrics + padding'],
    rectShape: ['rectangle shape', 'wraps inner box directly'],
    cornerRadius: ['cornerRadius', 'optional fillet param'],
    visibleOutline: ['Visible rectangle', 'emit Scene primitive'],
    connectionGeometry: ['Connection geometry', 'anchors & arc hit'],
    emit: 'emit',
    resolve: 'resolve',
  },
};
