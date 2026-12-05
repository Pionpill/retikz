import type { Lang } from '@/i18n';

export type NodePlaceFlowCopy = {
  entry: readonly [string, string];
  nonAnchor: readonly [string, string];
  anchorGroup: string;
  target: readonly [string, string];
  project: readonly [string, string];
  invert: readonly [string, string];
  output: readonly [string, string];
};

export const nodePlaceFlowI18n: Record<Lang, NodePlaceFlowCopy> = {
  zh: {
    entry: ['placeNode', 'provisional · pos · ctx'],
    nonAnchor: ['非锚点 / prepared.placement', '直接复用 provisional.geometry'],
    anchorGroup: "placeAnchorPositionedNode（kind: 'anchor'）",
    target: ['求目标世界点', 'evaluatePositionTargetWorld'],
    project: ['世界投影求 deltaGlobal', 'projectLayout − selfAnchor'],
    invert: ['逆变换求 deltaLocal', 'localDeltaOf · inverseScope'],
    output: ['NodePlacement', 'rect 与 contentCenter 同步平移'],
  },
  en: {
    entry: ['placeNode', 'provisional · pos · ctx'],
    nonAnchor: ['Non-anchor / prepared.placement', 'Reuse provisional.geometry'],
    anchorGroup: "placeAnchorPositionedNode (kind: 'anchor')",
    target: ['Target world point', 'evaluatePositionTargetWorld'],
    project: ['Project for deltaGlobal', 'projectLayout − selfAnchor'],
    invert: ['Invert for deltaLocal', 'localDeltaOf · inverseScope'],
    output: ['NodePlacement', 'Translate rect & contentCenter'],
  },
};
