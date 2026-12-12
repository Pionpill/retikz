import type { LayoutRect } from '../_layout';
import { createLayoutArtifactItem } from '../_layout';
import type { PlacedOverlayItem } from './layout-state';
import { OverlayPlacementKind } from './schema';
import type { OverlayLayoutArtifact } from './schema';

/**
 * 根据叠放容器与子项的最终定位结果，生成叠放布局的只读编译产物
 * @description 对按坐标定位的子项额外记录解析后的目标点与槽位锚点坐标，所有子项均保持作者声明顺序
 * @param params 组装叠放布局产物所需的最终布局数据
 * @param params.placedBySource 按作者顺序排列的已定位叠放子项
 * @param params.allocation 叠放容器的完整分配区域
 * @param params.content 扣除容器内边距后的内容区域
 * @returns 可供布局检查与辅助线生成的只读叠放布局产物
 */
export const createOverlayLayoutArtifact = ({
  placedBySource,
  allocation,
  content,
}: {
  placedBySource: ReadonlyArray<PlacedOverlayItem>;
  allocation: LayoutRect;
  content: LayoutRect;
}): OverlayLayoutArtifact => {
  const items = placedBySource.map(placed => {
    const base = createLayoutArtifactItem({
      key: placed.authored.key,
      sourceIndex: placed.sourceIndex,
      margin: placed.authored.margin,
      slotBounds: placed.slotBounds,
      result: placed.result,
      translation: placed.translation,
    });

    if (placed.authored.placement.kind === OverlayPlacementKind.Positioned) {
      return {
        ...base,
        placement: OverlayPlacementKind.Positioned,
        position: {
          target: {
            x: content.x + placed.authored.placement.at.x + placed.authored.offset.x,
            y: content.y + placed.authored.placement.at.y + placed.authored.offset.y,
          },
          slotAnchor: {
            x: placed.slotBounds.x + placed.authored.placement.anchor.x * placed.slotBounds.width,
            y: placed.slotBounds.y + placed.authored.placement.anchor.y * placed.slotBounds.height,
          },
        },
      };
    }

    return {
      ...base,
      placement: OverlayPlacementKind.Aligned,
    };
  });

  return {
    kind: 'overlay',
    container: { allocationBounds: allocation, contentBounds: content },
    items,
  };
};
