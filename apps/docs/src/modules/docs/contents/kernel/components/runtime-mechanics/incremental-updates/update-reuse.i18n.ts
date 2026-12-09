export const updateReuseI18n = {
  zh: {
    styleGroup: '仅改 Node A 样式（几何未变）',
    moveGroup: '移动 Node A 位置（锚点变化）',
    nodeADirty: ['Node A', '局部重编译'],
    pathReused: ['Path A → B', '复用上次产物'],
    pathDirty: ['Path A → B', '沿锚点依赖重算'],
    nodeBReused: ['Node B', '无关元素 · 复用缓存'],
  },
  en: {
    styleGroup: 'Style-only change on Node A (same geometry)',
    moveGroup: 'Move Node A (anchors changed)',
    nodeADirty: ['Node A', 'Recompiled'],
    pathReused: ['Path A → B', 'Reused from cache'],
    pathDirty: ['Path A → B', 'Recomputed via anchor'],
    nodeBReused: ['Node B', 'Unrelated · cached'],
  },
} as const;
