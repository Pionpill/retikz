import type { IRChild, CssColorValue } from '@retikz/core';

import type { LayoutArtifact } from '../schema';

/** 由当前布局实例的最终局部几何生成辅助图元，不进入持久化 IR */
export type LayoutGuides = (
  artifact: LayoutArtifact,
  appearance: Readonly<{ color: CssColorValue }>,
) => ReadonlyArray<IRChild>;

/** 默认只覆盖当前实例，subtree 向后代布局提供同一绘制函数 */
export type LayoutGuideInput =
  | LayoutGuides
  | Readonly<{
      /** 绘制当前容器（及 subtree 模式下的后代布局）辅助图元的投影函数 */
      draw: LayoutGuides;
      /**
       * 辅助绘制的作用范围；self 仅覆盖当前实例，subtree 同时向后代布局传递同一画法
       * @default 'self'
       */
      scope?: 'self' | 'subtree';
    }>;

/** 可独立开启和着色的默认绘制层 */
export type LayoutGuideLayer =
  | 'padding'
  | 'margin'
  | 'gap'
  | 'distributed'
  | 'tracks'
  | 'lines'
  | 'bounds'
  | 'slots'
  | 'position';

/** 默认辅助框的图层开关与配色配置，未指定的层沿用 base */
export type LayoutGuideOptions = Readonly<{
  /**
   * 未在 layers 中显式配置的默认层基准开关
   * @default 'all'
   */
  base?: 'all' | 'none';
  /** 按层覆写开关或指定独立颜色；true 复用实例主题色，false 跳过该层，颜色对象开启并覆盖主题色 */
  layers?: Partial<Record<LayoutGuideLayer, boolean | Readonly<{ color: CssColorValue }>>>;
}>;
