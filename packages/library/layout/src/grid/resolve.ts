import { resolveBoxSpacing } from '@retikz/core';

import type { CanonicalLayoutContainerBox, IRLayoutContainerBox, LayoutInsets } from '../_layout';
import { resolveLayoutContainerBox } from '../_layout';
import { GridLayoutSchema, GridPlacementSchema } from './schema';
import type { IRGridLayout, IRGridLayoutItem, IRGridPlacement } from './schema';

const DEFAULT_GRID_PLACEMENT_SPAN = GridPlacementSchema.shape.span.parse(undefined);
const DEFAULT_GRID_IMPLICIT_COLUMN = GridLayoutSchema.shape.implicitColumn.parse(undefined);
const DEFAULT_GRID_IMPLICIT_ROW = GridLayoutSchema.shape.implicitRow.parse(undefined);
const DEFAULT_GRID_AUTO_FLOW = GridLayoutSchema.shape.autoFlow.parse(undefined);
const DEFAULT_GRID_OVERLAP = GridLayoutSchema.shape.overlap.parse(undefined);
const DEFAULT_GRID_COLUMN_GAP = GridLayoutSchema.shape.columnGap.parse(undefined);
const DEFAULT_GRID_ROW_GAP = GridLayoutSchema.shape.rowGap.parse(undefined);
const DEFAULT_GRID_JUSTIFY_ITEMS = GridLayoutSchema.shape.justifyItems.parse(undefined);
const DEFAULT_GRID_ALIGN_ITEMS = GridLayoutSchema.shape.alignItems.parse(undefined);
const DEFAULT_GRID_JUSTIFY_CONTENT = GridLayoutSchema.shape.justifyContent.parse(undefined);
const DEFAULT_GRID_ALIGN_CONTENT = GridLayoutSchema.shape.alignContent.parse(undefined);

/** 已确定跨度的网格轴放置配置 */
export type CanonicalGridPlacement = IRGridPlacement & Required<Pick<IRGridPlacement, 'span'>>;

/** 已展开 margin 与轴放置配置的 Grid 子项 */
export type CanonicalGridLayoutItem = Omit<IRGridLayoutItem, 'margin' | 'column' | 'row'> & {
  /** 已展开为四边数值的子项外边距 */
  margin: LayoutInsets;
  /** 已展开简写的列放置声明 */
  column: CanonicalGridPlacement;
  /** 已展开简写的行放置声明 */
  row: CanonicalGridPlacement;
};

/** Grid 求解器消费的完整容器配置 */
export type CanonicalGridLayout = Pick<IRGridLayout, 'id' | 'key'> &
  Required<Omit<IRGridLayout, keyof IRLayoutContainerBox | 'children' | 'id' | 'key' | 'paintOnly' | 'pointerEvents'>> &
  CanonicalLayoutContainerBox & {
    /** 按作者顺序排列的已解析 Grid 子项 */
    children: Array<CanonicalGridLayoutItem>;
  };

/** 确定轴放置跨度，保留自动定位的空 start */
const resolveGridPlacement = (source: IRGridPlacement | undefined): CanonicalGridPlacement => ({
  ...source,
  span: source?.span ?? DEFAULT_GRID_PLACEMENT_SPAN,
});

/** 在轨道测量前确定 Grid 容器与子项配置 */
export const resolveGridLayout = (source: IRGridLayout): CanonicalGridLayout => ({
  ...source,
  ...resolveLayoutContainerBox(source),
  rows: source.rows ?? [],
  implicitColumn: source.implicitColumn ?? DEFAULT_GRID_IMPLICIT_COLUMN,
  implicitRow: source.implicitRow ?? DEFAULT_GRID_IMPLICIT_ROW,
  autoFlow: source.autoFlow ?? DEFAULT_GRID_AUTO_FLOW,
  overlap: source.overlap ?? DEFAULT_GRID_OVERLAP,
  columnGap: source.columnGap ?? DEFAULT_GRID_COLUMN_GAP,
  rowGap: source.rowGap ?? DEFAULT_GRID_ROW_GAP,
  justifyItems: source.justifyItems ?? DEFAULT_GRID_JUSTIFY_ITEMS,
  alignItems: source.alignItems ?? DEFAULT_GRID_ALIGN_ITEMS,
  justifyContent: source.justifyContent ?? DEFAULT_GRID_JUSTIFY_CONTENT,
  alignContent: source.alignContent ?? DEFAULT_GRID_ALIGN_CONTENT,
  children: (source.children ?? []).map(item => ({
    ...item,
    margin: resolveBoxSpacing(item.margin, 0),
    column: resolveGridPlacement(item.column),
    row: resolveGridPlacement(item.row),
  })),
});
