import type { IRPath } from '@retikz/core';

import type { LayoutGuideLayer, LayoutGuideOptions, LayoutGuides } from './contract';
import { guideCross, guideFrame, guideRing } from './primitives';

/**
 * 创建可按层开关和覆写颜色的默认布局辅助框绘制函数
 * @param options 图层基准开关与按层配色覆写；省略时默认启用全部图层并复用实例主题色
 * @returns 可直接传给 guides 属性的布局辅助绘制函数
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
    // 默认投影解释已求解的坐标，不继承主内容的 Path 填充、旋转和缩放
    return paths.length === 0 ? [] : [{ type: 'scope', defaults: { reset: true }, children: paths }];
  };

/** 默认启用所有辅助层，颜色取当前容器的主题色 */
export const layoutGuides: LayoutGuides = /* @__PURE__ */ createLayoutGuides();
