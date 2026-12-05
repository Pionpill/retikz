import type { Lang } from '@/i18n';

export type NodeLabelFlowCopy = {
  entry: readonly [string, string];
  hitMeas: readonly [string, string];
  measure: readonly [string, string];
  measured: readonly [string, string];
  hitPlace: readonly [string, string];
  placeGroup: string;
  border: readonly [string, string];
  box: readonly [string, string];
  aaGuard: readonly [string, string];
  output: readonly [string, string];
};

export const nodeLabelFlowI18n: Record<Lang, NodeLabelFlowCopy> = {
  zh: {
    entry: ['canon.labels[i]', 'text · position · distance'],
    hitMeas: ['命中 measurement', '跳过文本与公式测量'],
    measure: ['measureNodeLabel', 'layoutTextBlock 折行测量'],
    measured: ['MeasuredLabel', 'lineLayout 尺寸结果'],
    hitPlace: ['命中 placement', '跳过边界采样与偏移'],
    placeGroup: 'placeNodeLabel 局部相对放置',
    border: ['calculateNodeLabelBorderPoint', 'rotate === 0 零拷贝轴对齐采样'],
    box: ['placeLabelBox', '外法向 · 切向 · keepUpright'],
    aaGuard: ['三类附着模式', '边比例 · 角度 · 命名锚点统一求边界'],
    output: ['NodeLabelLayout', 'centerOffset + rotateDeg'],
  },
  en: {
    entry: ['canon.labels[i]', 'text · position · distance'],
    hitMeas: ['measurement hit', 'Skip text & TeX measure'],
    measure: ['measureNodeLabel', 'layoutTextBlock wrapping'],
    measured: ['MeasuredLabel', 'lineLayout dimensions'],
    hitPlace: ['placement hit', 'Skip border sample & offset'],
    placeGroup: 'placeNodeLabel relative placement',
    border: ['calculateNodeLabelBorderPoint', 'Zero-copy fast path at rotate === 0'],
    box: ['placeLabelBox', 'Outward · tangent · keepUpright'],
    aaGuard: ['Three attachment forms', 'Side fraction · angle · named anchor'],
    output: ['NodeLabelLayout', 'centerOffset + rotateDeg'],
  },
};
