import type { OpenString } from '@retikz/foundation';
import type { BoundsRect } from '@retikz/math';

import type { FontStyle, FontWeightKeyword } from '../../schemas';
import type { ScenePrimitiveBase, ScenePrimitiveOpacity } from './base';

type SceneFontWeight = OpenString<FontWeightKeyword> | number;

/** 单行文本内容与样式覆盖，未指定的样式字段继承块级 `TextPrimitive` */
export type TextLine = {
  /** 行文字内容 */
  text: string;
  /**
   * 行级字号覆盖（绘图坐标单位）；省略时继承块级 `TextPrimitive.fontSize`
   * @default TextPrimitive.fontSize
   */
  fontSize?: number;
  /**
   * 行级字体族覆盖（CSS `font-family`）；省略时继承块级 `TextPrimitive.fontFamily`
   * @default TextPrimitive.fontFamily
   */
  fontFamily?: string;
  /**
   * 行级字重覆盖（CSS `font-weight`）；省略时继承块级 `TextPrimitive.fontWeight`
   * @default TextPrimitive.fontWeight
   */
  fontWeight?: SceneFontWeight;
  /**
   * 行级字形覆盖；省略时继承块级 `TextPrimitive.fontStyle`
   * @default TextPrimitive.fontStyle
   */
  fontStyle?: FontStyle;
  /**
   * 行级文字颜色覆盖；省略时继承块级 `TextPrimitive.fill`
   * @default TextPrimitive.fill
   */
  fill?: string;
  /**
   * 行级不透明度覆盖，范围 `[0, 1]`；省略时继承块级 `TextPrimitive.opacity`
   * @default TextPrimitive.opacity
   */
  opacity?: number;
};

/** 文本图元的文字内容、字体、定位与度量 */
export type TextPrimitiveContent = {
  /** 锚点横坐标（具体含义由 align 决定） */
  x: number;
  /** 锚点纵坐标（具体含义由 baseline 决定） */
  y: number;
  /** 至少 1 行；单行节点也用 `[{ text: 'Hello' }]` */
  lines: Array<TextLine>;
  /** 已解析的字号，采用场景坐标单位 */
  fontSize: number;
  /**
   * 块级字体族
   * @default 'sans-serif'
   */
  fontFamily?: string;
  /**
   * 块级字重
   * @default 'normal'
   */
  fontWeight?: SceneFontWeight;
  /**
   * 块级字形
   * @default 'normal'
   */
  fontStyle?: FontStyle;
  /** 文本相对定位点的水平对齐方式 */
  align: 'start' | 'middle' | 'end';
  /** 定位点对应的文本基线方式 */
  baseline: 'top' | 'middle' | 'bottom' | 'alphabetic';
  /** 行高，多行下相邻行的垂直距离 */
  lineHeight: number;
  /** 编译期算好的整块文字宽度 = max line width */
  measuredWidth: number;
  /** 编译期解析的整块文字视觉盒高度 */
  measuredHeight: number;
  /**
   * 块级文字颜色
   * @default 'currentColor'
   */
  fill?: string;
};

/**
 * 文本原语（measuredWidth/Height 由 Scene 编译阶段算好）
 * @description 多行 lines 至少 1 行；renderer 按 lineHeight 堆叠每行、按 baseline 在 (x,y) 锚点上下对齐。顶层属性是块级默认，单行 TextLine 可覆盖
 */
export type TextPrimitive = ScenePrimitiveBase &
  Pick<ScenePrimitiveOpacity, 'opacity'> &
  TextPrimitiveContent & {
    /** 标识文本场景图元 */
    type: 'text';
  };

/**
 * 根据文本图元的度量尺寸、水平对齐和基线计算其轴对齐外接矩形
 * @param primitive 文本图元内容
 * @returns 文本块的轴对齐外接矩形
 */
export const computeSceneTextBounds = (primitive: TextPrimitiveContent): BoundsRect => {
  const x =
    primitive.align === 'start'
      ? primitive.x
      : primitive.align === 'middle'
        ? primitive.x - primitive.measuredWidth / 2
        : primitive.x - primitive.measuredWidth;
  const y =
    primitive.baseline === 'top'
      ? primitive.y
      : primitive.baseline === 'middle'
        ? primitive.y - primitive.measuredHeight / 2
        : primitive.baseline === 'alphabetic'
          ? // alphabetic 锚点属于首行，后续行向下展开，不能把整块高度都扣到首行上方
            primitive.y - primitive.measuredHeight + (primitive.lines.length - 1) * primitive.lineHeight
          : primitive.y - primitive.measuredHeight;

  return { x, y, width: primitive.measuredWidth, height: primitive.measuredHeight };
};
