import type { IRPath } from '@retikz/core';

import type { LayoutGuides } from './contract';
import { guideCross, guideFrame, guideRing } from './primitives';

/** 绘制容器、槽位及该模式实际求出的轨道、间隔或定位点 */
export const layoutGuides: LayoutGuides = (artifact, { color }) => {
  const content = artifact.container.contentBounds;
  const paths: Array<IRPath> = [];
  paths.push(...guideRing(artifact.container.allocationBounds, content, color, 45));
  for (const item of artifact.items) paths.push(...guideRing(item.marginBounds, item.slotBounds, color, -45));
  if (artifact.kind !== 'overlay') {
    for (const space of artifact.spacing) {
      paths.push(guideFrame(space.bounds, color, space.kind === 'gap' ? -45 : undefined));
    }
  }
  if (artifact.kind === 'grid') {
    for (const column of artifact.columns)
      paths.push(guideFrame({ ...content, x: column.start, width: column.size }, color));
    for (const row of artifact.rows) paths.push(guideFrame({ ...content, y: row.start, height: row.size }, color));
  } else if (artifact.kind === 'flex') {
    for (const line of artifact.lines) {
      const rect =
        line.mainAxis === 'x'
          ? { x: line.mainStart, y: line.crossStart, width: line.mainSize, height: line.crossSize }
          : { y: line.mainStart, x: line.crossStart, height: line.mainSize, width: line.crossSize };
      paths.push(guideFrame(rect, color));
    }
  }
  paths.push(guideFrame(artifact.container.allocationBounds, color), guideFrame(content, color));
  for (const item of artifact.items) paths.push(guideFrame(item.slotBounds, color));
  if (artifact.kind === 'overlay') {
    for (const item of artifact.items) {
      if (item.placement !== 'positioned') continue;
      const { target, slotAnchor } = item.position;
      paths.push(
        guideFrame({ x: slotAnchor.x - 2, y: slotAnchor.y - 2, width: 4, height: 4 }, color),
        guideCross(target, color),
      );
    }
  }
  // 默认投影解释已求解的坐标，不继承主内容的 Path 填充、旋转和缩放
  return [{ type: 'scope', defaults: { reset: true }, children: paths }];
};
