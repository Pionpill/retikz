import type { IRChild } from '@retikz/core';
import type { PropertyPath } from '@retikz/foundation';
import type { BoundsInsets } from '@retikz/math';

import type { IRSurface } from '../../../presentation/surface';
import type { IRCell, IRCellLayout, IRCellStyle } from '../schema';

/** 单元格解析器接收的单格输入，在通用 `IRCell` 基础上额外允许按内容宽度自适应的布局策略 */
export type CellResolveSource = Omit<IRCell, 'layout'> & {
  /** 单元格布局覆写，支持数组专属的 `'content'` 宽度策略 */
  layout?: Omit<IRCellLayout, 'width'> & {
    /** 单元格宽度；支持固定数值、随集合规则计算的 `'auto'`，或仅由内容决定的 `'content'` */
    width?: number | 'auto' | 'content';
  };
};

/** 解析单个单元格时传入的继承配置、角色标记与源码位置信息 */
export type CellResolveContext = {
  /** 显式绘图内容在作者输入中的属性路径，供编译测量阶段关联原始子节点 */
  contentPath?: PropertyPath;
  /** 所属集合的全局单元格样式配置，优先级低于角色样式与单格样式 */
  overallStyle?: IRCellStyle;
  /** 所属集合的全局单元格布局配置，优先级低于角色布局与单格布局 */
  overallLayout?: CellResolveSource['layout'];
  /** 单元格在结构中承担特定角色（如 Map 键或值）时的样式覆写 */
  roleStyle?: IRCellStyle;
  /** 单元格在结构中承担特定角色（如 Map 键或值）时的布局覆写 */
  roleLayout?: IRCellLayout;
  /**
   * 标记当前单元格是否为 Map 的键单元格
   * @description 为 `true` 且未显式指定填充不透明度时，回退采用 `KeyCellDefaultsSchema` 的默认填充不透明度
   * @default false
   */
  isKey?: boolean;
};

/** 已完成样式继承、文本展开与默认值补全的规范化单元格，供测量与排布阶段直接消费 */
export type CanonicalCell = Omit<CellResolveSource, 'content' | 'style' | 'layout'> & {
  /** 除主 `id` 外指向同一单元格的附加引用标识列表 */
  aliasIds?: Array<string>;
  /** 显式绘图内容在作者输入中的属性路径，仅在内容为绘图对象且提供路径时保留 */
  contentPath?: PropertyPath;

  /** 单元格内的绘图子项；原始字符串输入已展开为文本节点，省略时表示空格 */
  content?: IRChild;
  /** 合并集合整体、角色、单格覆写及基础默认值后的最终单元格视觉样式 */
  style: NonNullable<IRCell['style']> & {
    /** 最终生效的单元格背景填充 */
    fill: NonNullable<NonNullable<IRCell['style']>['fill']>;
    /** 最终生效的不透明度配置，保证包含填充不透明度 `fill`，按需保留整体与描边不透明度 */
    opacity: { overall?: number; fill: number; stroke?: number };
    /** 最终生效的单元格边框描边样式 */
    stroke: NonNullable<NonNullable<IRCell['style']>['stroke']>;
    /** 最终生效的单元格圆角半径 */
    cornerRadius: number;
  };
  /** 合并继承配置并补齐四边内边距与溢出策略后的最终单元格布局 */
  layout: Omit<NonNullable<CellResolveSource['layout']>, 'padding' | 'overflow'> & {
    /** 内容与单元格边框之间的四边内边距数值 */
    padding: BoundsInsets;
    /** 内容超出单元格边界时的可见或裁剪策略 */
    overflow: NonNullable<IRSurface['overflow']>;
  };
};
