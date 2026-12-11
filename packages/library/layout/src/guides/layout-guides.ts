import type { IRPath } from '@retikz/core';

import type { LayoutGuideLayer, LayoutGuideOptions, LayoutGuides } from './contract';
import { guideCross, guideFrame, guideRing } from './primitives';

/**
 * 创建内置的布局辅助框绘制函数，支持按图层控制显隐与自定义配色
 *
 * @param options 图层基准开关与按层覆写配置；省略时启用全部图层并统一使用当前容器的主题色
 * @returns 可直接传入布局容器 `guides` 选项的 `LayoutGuides` 绘制函数
 */
export const createLayoutGuides =
  (options?: LayoutGuideOptions): LayoutGuides =>
  (artifact, { color }) => {
    const layerColor = (layer: LayoutGuideLayer) => {
      const setting = options?.layers?.[layer] ?? options?.base !== 'none';
      return typeof setting === 'object' ? setting.color : setting ? color : undefined;
    };
    const content = artifact.container.contentBounds;
    const paths: Array<IRPath> = [];
    const padding = layerColor('padding');
    if (padding !== undefined) paths.push(...guideRing(artifact.container.allocationBounds, content, padding, 45));
    const margin = layerColor('margin');
    if (margin !== undefined)
      for (const item of artifact.items) paths.push(...guideRing(item.marginBounds, item.slotBounds, margin, -45));
    if (artifact.kind !== 'overlay') {
      const gap = layerColor('gap');
      const distributed = layerColor('distributed');
      for (const space of artifact.spacing) {
        const spacing = space.kind === 'gap' ? gap : distributed;
        if (spacing !== undefined)
          paths.push(guideFrame(space.bounds, spacing, space.kind === 'gap' ? -45 : undefined));
      }
    }
    if (artifact.kind === 'grid') {
      const tracks = layerColor('tracks');
      if (tracks !== undefined) {
        for (const column of artifact.columns)
          paths.push(guideFrame({ ...content, x: column.start, width: column.size }, tracks));
        for (const row of artifact.rows) paths.push(guideFrame({ ...content, y: row.start, height: row.size }, tracks));
      }
    } else if (artifact.kind === 'flex') {
      const lines = layerColor('lines');
      if (lines !== undefined) {
        for (const line of artifact.lines) {
          const rect =
            line.mainAxis === 'x'
              ? { x: line.mainStart, y: line.crossStart, width: line.mainSize, height: line.crossSize }
              : { y: line.mainStart, x: line.crossStart, height: line.mainSize, width: line.crossSize };
          paths.push(guideFrame(rect, lines));
        }
      }
    }
    const bounds = layerColor('bounds');
    if (bounds !== undefined)
      paths.push(guideFrame(artifact.container.allocationBounds, bounds), guideFrame(content, bounds));
    const slots = layerColor('slots');
    if (slots !== undefined) for (const item of artifact.items) paths.push(guideFrame(item.slotBounds, slots));
    if (artifact.kind === 'overlay') {
      const position = layerColor('position');
      if (position !== undefined) {
        for (const item of artifact.items) {
          if (item.placement !== 'positioned') continue;
          const { target, slotAnchor } = item.position;
          paths.push(
            guideFrame({ x: slotAnchor.x - 2, y: slotAnchor.y - 2, width: 4, height: 4 }, position),
            guideCross(target, position),
          );
        }
      }
    }
    // 在独立作用域中重置继承样式，确保辅助线直接按已求解坐标绘制，不受主内容填充、旋转或缩放影响
    return paths.length === 0 ? [] : [{ type: 'scope', defaults: { reset: true }, children: paths }];
  };

/** 预置的默认布局辅助框绘制函数，启用全部图层并使用当前容器的主题色着色 */
export const layoutGuides: LayoutGuides = /* @__PURE__ */ createLayoutGuides();
