import type { Lang } from '@/i18n';

/** 自定义形状解析流程图的双语文案 */
export type CustomShapeFlowCopy = Readonly<{
  ref: readonly [string, string];
  compile: readonly [string, string];
  registry: readonly [string, string];
  scene: readonly [string, string];
  geometry: readonly [string, string];
}>;

export const customShapeFlowI18n: Record<Lang, CustomShapeFlowCopy> = {
  zh: {
    ref: ['node.shape（JSON）', '形状名与可序列化参数'],
    compile: ['查表与参数校验', '归一预设并校验 paramsSchema'],
    registry: ['统一 ShapeRegistry', '合并内置与自定义 ShapeDefinition'],
    scene: ['Scene 图元', 'emit 生成可见图形'],
    geometry: ['边界与 anchors', '供连线与定位消费'],
  },
  en: {
    ref: ['node.shape (JSON)', 'shape name & serializable params'],
    compile: ['Lookup & validation', 'normalize preset & paramsSchema'],
    registry: ['Unified ShapeRegistry', 'built-in & custom ShapeDefinitions'],
    scene: ['Scene primitives', 'visible output from emit'],
    geometry: ['Boundary & anchors', 'consumed by paths & placement'],
  },
};
