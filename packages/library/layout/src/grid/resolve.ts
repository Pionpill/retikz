import { resolveBoxSpacing } from '@retikz/core';

import type { CanonicalLayoutContainerBox, IRLayoutContainerBox } from '../shared';
import { resolveLayoutContainerBox } from '../shared';
import { GridLayoutSchema, GridPlacementSchema } from './schema';
import type { IRGridLayout, IRGridPlacement, IRGridLayoutItem } from './types';

/** 已确定跨度的网格轴放置配置 */
export type CanonicalGridPlacement = IRGridPlacement & Required<Pick<IRGridPlacement, 'span'>>;

/** 已展开 margin 与轴放置配置的 Grid 子项 */
export type CanonicalGridLayoutItem = Omit<IRGridLayoutItem, 'margin' | 'column' | 'row'> & {
  /** 已展开为四边数值的子项外边距 */
  margin: ReturnType<typeof resolveBoxSpacing>;
  /** 已展开简写的列放置声明 */
  column: CanonicalGridPlacement;
  /** 已展开简写的行放置声明 */
  row: CanonicalGridPlacement;
};

/** Grid 求解器消费的完整容器配置 */
export type CanonicalGridLayout = Pick<IRGridLayout, 'id' | 'key'> &
  Required<Omit<IRGridLayout, keyof IRLayoutContainerBox | 'children' | 'id' | 'key'>> &
  CanonicalLayoutContainerBox & {
    /** 按作者顺序排列的已解析 Grid 子项 */
    children: Array<CanonicalGridLayoutItem>;
  };

/** 确定轴放置跨度，保留自动定位的空 start */
export const resolveGridPlacement = (source: IRGridPlacement | undefined): CanonicalGridPlacement => ({
  ...source,
  span: source?.span ?? GridPlacementSchema.shape.span.parse(undefined),
});

/** 在轨道测量前确定 Grid 容器与子项配置 */
export const resolveGridLayout = (source: IRGridLayout): CanonicalGridLayout => ({
  ...source,
  ...resolveLayoutContainerBox(source),
  rows: source.rows ?? GridLayoutSchema.shape.rows.parse(undefined),
  implicitColumn: source.implicitColumn ?? GridLayoutSchema.shape.implicitColumn.parse(undefined),
  implicitRow: source.implicitRow ?? GridLayoutSchema.shape.implicitRow.parse(undefined),
  autoFlow: source.autoFlow ?? GridLayoutSchema.shape.autoFlow.parse(undefined),
  overlap: source.overlap ?? GridLayoutSchema.shape.overlap.parse(undefined),
  columnGap: source.columnGap ?? GridLayoutSchema.shape.columnGap.parse(undefined),
  rowGap: source.rowGap ?? GridLayoutSchema.shape.rowGap.parse(undefined),
  justifyItems: source.justifyItems ?? GridLayoutSchema.shape.justifyItems.parse(undefined),
  alignItems: source.alignItems ?? GridLayoutSchema.shape.alignItems.parse(undefined),
  justifyContent: source.justifyContent ?? GridLayoutSchema.shape.justifyContent.parse(undefined),
  alignContent: source.alignContent ?? GridLayoutSchema.shape.alignContent.parse(undefined),
  children: (source.children ?? GridLayoutSchema.shape.children.parse(undefined)).map(item => ({
    ...item,
    margin: resolveBoxSpacing(item.margin, 0),
    column: resolveGridPlacement(item.column),
    row: resolveGridPlacement(item.row),
  })),
});
