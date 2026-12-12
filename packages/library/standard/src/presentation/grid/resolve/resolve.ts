import { computeGridBounds } from '../bounds';
import { GridLineInputSchema, GridSchema } from '../schema';
import type { IRGrid, IRGridLine } from '../schema';
import type { CanonicalGrid, CanonicalGridLine } from './types';

/**
 * 补齐单个方向网格线的间距、边界补齐、主线偏移与对齐基准默认值
 * @description 未显式指定 `origin` 时默认对齐到当前方向的局部下界 `min`；单轴格点上限在后续枚举时统一检查
 * @param source 单方向网格线原始输入
 * @param min 当前方向网格局部范围的下界坐标
 * @returns 全部必选数值均已确定的单方向网格线配置
 */
const resolveGridLine = (source: IRGridLine, min: number): CanonicalGridLine => {
  const line: CanonicalGridLine = {
    ...source,
    spacing: source.spacing ?? GridLineInputSchema.shape.spacing.parse(undefined),
    includeBoundary: source.includeBoundary ?? GridLineInputSchema.shape.includeBoundary.parse(undefined),
    major:
      source.major === undefined
        ? undefined
        : {
            ...source.major,
            offset: source.major.offset ?? GridLineInputSchema.shape.major.unwrap().shape.offset.parse(undefined),
          },
    origin: source.origin ?? min,
  };
  return line;
};

/**
 * 将网格原始输入规范化为供下沉编译使用的完整配置
 * @description 统一换算边界范围，将布尔开关或共用线条配置展开为独立的竖直与水平方向配置，并补齐外框的默认参数
 * @param source 持久化的网格复合图元输入
 * @returns 边界、线条与外框均已规范化的网格配置
 */
export const resolveGrid = (source: IRGrid): CanonicalGrid => {
  const bounds = computeGridBounds(source.bounds);
  const line = source.line;
  const pair =
    typeof line === 'object' && 'vertical' in line
      ? line
      : {
          vertical: typeof line === 'object' ? line : {},
          horizontal: typeof line === 'object' ? line : {},
        };

  return {
    ...source,
    bounds,
    line:
      line === false
        ? false
        : {
            vertical: resolveGridLine(pair.vertical, bounds.minX),
            horizontal: resolveGridLine(pair.horizontal, bounds.minY),
          },
    border:
      source.border === undefined
        ? undefined
        : {
            ...source.border,
            padding: source.border.padding ?? GridSchema.shape.border.unwrap().shape.padding.parse(undefined),
            order: source.border.order ?? GridSchema.shape.border.unwrap().shape.order.parse(undefined),
            extendLines:
              source.border.extendLines ?? GridSchema.shape.border.unwrap().shape.extendLines.parse(undefined),
          },
  };
};
