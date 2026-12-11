import type {
  CompositeCompileChild,
  CompositeCompileContext,
  CompositeCompileResult,
  CompositeCompileScopeProps,
  IRChild,
  IRNode,
  LayoutChildResult,
} from '@retikz/core';
import { intrinsicLayoutProposal, requiredLayoutProbe, resolveLayoutAxisSize } from '@retikz/layout';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../_shared/errors';
import { roundedRectClip, roundedRectPath } from '../../_shared/geometry';
import type { CanonicalCell } from './resolve';

/** 单元格经过自然尺寸测量后的中间结果，记录规范化单元格、内容探测结果及含内边距的所需宽高 */
export type MeasuredCell = {
  /** 已完成样式与布局继承的规范化单元格 */
  cell: CanonicalCell;

  /** 格内绘图内容的自然布局探测结果；无内容时为 `undefined` */
  result?: LayoutChildResult;

  /** 单元格所需总宽度；显式指定数值宽度时直接采用，否则为内容宽度加上左右内边距 */
  width: number;

  /** 单元格所需总高度；显式指定数值高度时直接采用，否则为内容高度加上上下内边距 */
  height: number;
};

/** 单个单元格在集合局部坐标系中的最终放置位置、边框尺寸与角色标识 */
export type CellPlacement = {
  /** 该单元格对应的自然测量结果 */
  measured: MeasuredCell;
  /** 单元格左上角在集合局部坐标系中的横坐标 */
  x: number;
  /** 单元格左上角在集合局部坐标系中的纵坐标 */
  y: number;
  /** 分配给单元格边框区域的最终宽度 */
  width: number;
  /** 分配给单元格边框区域的最终高度 */
  height: number;
  /** 标识该单元格所属集合类型及键值角色的类别 */
  role: 'queue-cell' | 'stack-cell' | 'chain-cell' | 'array-cell' | 'matrix-cell' | 'map-key' | 'map-value';
};

/**
 * 提取单元格的文字与颜色样式作为作用域默认配置，使内容在测量探测与最终回放两个阶段保持一致的继承样式
 *
 * @param cell 已规范化的单元格
 * @returns 供单元格内容作用域使用的 `defaults` 配置
 */
const cellContentDefaults = (cell: CanonicalCell): NonNullable<CompositeCompileScopeProps['defaults']> => {
  const { font, textColor, color } = cell.style;
  const textStyle = { ...(font === undefined ? {} : { font }), ...(textColor === undefined ? {} : { textColor }) };
  return {
    ...(color === undefined ? {} : { style: { color } }),
    node: { style: textStyle, label: textStyle },
    path: { label: textStyle },
  };
};

/**
 * 对单个规范化单元格的内容执行自然尺寸探测，并结合显式尺寸与内边距计算所需宽高
 *
 * @param cell 已完成样式与布局继承的规范化单元格
 * @param context 复合组件编译上下文
 * @param scope 单元格内容测量所继承的父级作用域配置
 * @returns 包含内容探测结果与单元格所需总宽高的测量对象
 */
export const measureCell = (
  cell: CanonicalCell,
  context: CompositeCompileContext,
  scope: CompositeCompileScopeProps,
): MeasuredCell => {
  const result =
    cell.content === undefined
      ? undefined
      : requiredLayoutProbe(
          context.withScope(scope).withScope({ defaults: cellContentDefaults(cell) }),
          cell.contentPath === undefined ? cell.content : context.selectSourceChild(cell.contentPath),
          intrinsicLayoutProposal('natural'),
        );
  const { padding, width, height } = cell.layout;

  return {
    cell,
    result,
    width: typeof width === 'number' ? width : (result?.slotSize.width ?? 0) + padding.left + padding.right,
    height: typeof height === 'number' ? height : (result?.slotSize.height ?? 0) + padding.top + padding.bottom,
  };
};

/**
 * 根据单元格边框区域生成不可见的占位参考节点，用于在场景中以标识名暴露单元格几何边界供连线或定位引用
 *
 * @param id 单元格的主引用标识
 * @param bounds 单元格在集合局部坐标系中的边框矩形
 * @param aliasIds 指向同一单元格的附加别名列表
 * @returns 透明且无描边的矩形参考节点 `IRNode`
 */
export const cellReferenceNode = (
  id: string,
  bounds: { x: number; y: number; width: number; height: number },
  aliasIds?: Array<string>,
): IRNode => ({
  type: 'node',
  id,
  ...(aliasIds === undefined ? {} : { aliasIds }),
  position: [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2],
  shape: 'rectangle',
  style: { fill: 'none', stroke: 'none', strokeWidth: 0 },
  layout: { minimumSize: { width: bounds.width, height: bounds.height }, padding: 0, margin: 0 },
});

/**
 * 将已定位并测量的单个单元格编译为作用域子项，按背景填充、居中内容（按需圆角裁剪）与边框描边三层顺序输出
 *
 * @param placed 单元格的最终放置位置、边框尺寸与测量结果
 * @param context 复合组件编译上下文
 * @returns 表示该单元格完整视觉层次的编译子项
 */
const emitCell = (placed: CellPlacement, context: CompositeCompileContext): CompositeCompileChild => {
  const {
    measured: { cell, result },
    x,
    y,
    width,
    height,
  } = placed;
  const { fill, cornerRadius, font, textColor, opacity, color, ...borderStyle } = cell.style;
  const border = { ...borderStyle, ...(opacity.stroke === undefined ? {} : { opacity: { stroke: opacity.stroke } }) };
  void font;
  void textColor;
  const radius = Math.min(cornerRadius, width / 2, height / 2);
  const { padding, overflow } = cell.layout;
  const cx = Math.max(0, Math.min(width, (width + padding.left - padding.right) / 2));
  const cy = Math.max(0, Math.min(height, (height + padding.top - padding.bottom) / 2));

  return context.createScope(
    {
      transforms: [{ kind: 'translate', x, y }],
      defaults: {
        style: {
          ...(color === undefined ? {} : { color }),
          ...(opacity.overall === undefined ? {} : { opacity: opacity.overall }),
        },
      },
    },
    [
      roundedRectPath(width, height, radius, {
        zIndex: -1,
        style: { fill, stroke: 'none', opacity: { fill: opacity.fill } },
      }),
      ...(result === undefined
        ? []
        : [
            context.createScope(
              {
                zIndex: 0,
                defaults: cellContentDefaults(cell),
                ...(overflow === 'clip' ? { clip: roundedRectClip(width, height, radius) } : {}),
              },
              [
                context.replay(result, {
                  transforms: [
                    {
                      kind: 'translate',
                      x: cx - result.slotSize.width / 2 - result.allocationBounds.x,
                      y: cy - result.slotSize.height / 2 - result.allocationBounds.y,
                    },
                  ],
                }),
              ],
            ),
          ]),
      roundedRectPath(width, height, radius, { zIndex: 1, style: { ...border, fill: 'none' } }),
    ],
  );
};

/** 编译一组已排布单元格时的容器尺寸、作用域与附加内容配置 */
type CompileCellsOptions = {
  /** 集合排布内容所需的自然宽度 */
  width: number;
  /** 集合排布内容所需的自然高度 */
  height: number;
  /** 包裹整个集合输出的作用域配置 */
  scope: CompositeCompileScopeProps;
  /**
   * 除单元格之外一并输出的额外编译子项（如开口边框、索引标签、操作箭头）
   *
   * @default []
   */
  extra?: Array<CompositeCompileChild>;
  /**
   * 集合整体的外部标签及其文本样式配置
   *
   * @default {}
   */
  decoration?: Pick<IRNode, 'label' | 'style'>;
};

/**
 * 解析集合最终分配边界，并将已排布单元格、附加子项、集合级装饰标签及带标识单元格的参考节点汇总输出为复合编译结果
 *
 * @param cells 已确定位置与尺寸的单元格放置列表
 * @param options 集合自然宽高、外层作用域、附加子项与装饰标签配置
 * @param context 复合组件编译上下文
 * @returns 包含最终分配边界与顶层作用域子项的复合编译结果
 * @throws {RetikzStandardError} 当父级布局分配的宽度或高度小于集合所需自然尺寸（容差 `1e-8`）时抛出 `RetikzStandardErrorCode.PipelineInvariant` 错误
 */
export const compileCells = (
  cells: Array<CellPlacement>,
  options: CompileCellsOptions,
  context: CompositeCompileContext,
): CompositeCompileResult => {
  const { width, height, scope, extra = [], decoration = {} } = options;
  const axisSize = (axis: 'x' | 'y', natural: number) =>
    resolveLayoutAxisSize({
      axis,
      policy: { kind: 'content' },
      proposal: context.proposal[axis],
      minimumContribution: natural,
      naturalContribution: natural,
    }).allocationSize;
  const allocationBounds = { x: 0, y: 0, width: axisSize('x', width), height: axisSize('y', height) };
  if (width > allocationBounds.width + 1e-8 || height > allocationBounds.height + 1e-8)
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.PipelineInvariant,
      message: 'Collection allocation cannot fit its cells and gaps.',
      details: { width, height, allocation: allocationBounds },
    });

  const children: Array<IRChild | CompositeCompileChild> = cells.map(cell => emitCell(cell, context));
  children.push(...extra);
  if (decoration.label !== undefined || scope.id !== undefined) {
    const { font, textColor, color, opacity } = decoration.style ?? {};
    children.push({
      type: 'scope',
      children: [
        {
          type: 'node',
          position: [allocationBounds.width / 2, allocationBounds.height / 2],
          shape: 'rectangle',
          boundary: 'shape',
          rotate: 0,
          scale: 1,
          cornerRadius: 0,
          style: {
            fill: 'none',
            stroke: 'none',
            strokeWidth: 0,
            shadow: 'none',
            blendMode: 'normal',
            ...(font === undefined ? {} : { font }),
            ...(textColor === undefined ? {} : { textColor }),
            ...(color === undefined ? {} : { color }),
            ...(opacity === undefined ? {} : { opacity }),
          },
          layout: {
            width: allocationBounds.width,
            minimumSize: { width: allocationBounds.width, height: allocationBounds.height },
            padding: 0,
            margin: 0,
          },
          ...(decoration.label === undefined ? {} : { label: decoration.label }),
        },
      ],
    });
  }

  for (const {
    measured: { cell },
    x,
    y,
    width: cellWidth,
    height: cellHeight,
  } of cells) {
    if (cell.id === undefined) continue;

    const bounds = { x, y, width: cellWidth, height: cellHeight };
    children.push({
      type: 'scope',
      defaults: { reset: ['node'] },
      children: [cellReferenceNode(cell.id, bounds, cell.aliasIds)],
    });
  }

  return { allocationBounds, children: [context.createScope(scope, children)] };
};
