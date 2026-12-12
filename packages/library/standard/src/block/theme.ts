/** Block 外壳未指定 `color` 时使用的默认主题强调色，用于头部前后缀装饰的背景与文字着色 */
export const DEFAULT_BLOCK_COLOR = '#2563eb';

/**
 * 生成 `blockHeader` 前缀或后缀装饰容器的表面外观与默认节点样式
 * @description `prefix` 采用 8px 圆角和 14px 字号；`suffix` 采用 4px 圆角、12px 字号及上下 2px、左右 4px 的内边距。
 * 两者均使用 12% 不透明度的主题色作为背景填充，并继承主题色作为文字颜色
 * @param color 当前 Block 生效的主题强调色
 * @param slot 装饰所在槽位（`'prefix'` 或 `'suffix'`）
 * @returns 可直接传递给 Surface 容器的圆角、背景及默认节点样式配置
 */
export const blockAffixAppearance = (color: string, slot: 'prefix' | 'suffix') => ({
  cornerRadius: slot === 'suffix' ? 4 : 8,
  background: { fill: color, opacity: { fill: 0.12 } },
  defaults: {
    node: {
      ...(slot === 'suffix' ? { layout: { padding: { top: 2, right: 4, bottom: 2, left: 4 } } } : {}),
      style: { font: { size: slot === 'suffix' ? 12 : 14 }, textColor: color, stroke: 'none' },
    },
  },
});
