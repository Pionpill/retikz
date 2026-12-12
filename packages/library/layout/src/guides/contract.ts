import type { IRChild, CssColorValue } from '@retikz/core';

import type { LayoutArtifact } from '../schema';

/**
 * 根据布局容器编译产出的局部几何信息生成叠加辅助图元的绘制函数
 * @description 仅在编译期运行时调用，将返回的辅助图元叠加绘制在布局内容上方
 * @param artifact 当前布局容器的编译产物，包含容器边界、子项槽位、行轨与间距等几何数据
 * @param appearance 当前容器分配到的辅助线外观配置，包含从主题色板选取的默认着色 `color`
 * @returns 叠加渲染在容器局部坐标系中的辅助图元列表
 */
export type LayoutGuides = (
  artifact: LayoutArtifact,
  appearance: Readonly<{ color: CssColorValue }>,
) => ReadonlyArray<IRChild>;

/**
 * 布局容器运行时 `guides` 选项的输入形式
 * @description 可直接传入绘制函数（仅作用于当前容器），或传入配置对象以控制是否将同一绘制函数透传至后代布局容器
 */
export type LayoutGuideInput =
  | LayoutGuides
  | Readonly<{
      /** 用于生成当前容器（以及 `subtree` 模式下后代布局容器）辅助图元的绘制函数 */
      draw: LayoutGuides;
      /**
       * 辅助绘制的作用范围；`'self'` 仅作用于当前布局容器，`'subtree'` 同时向后代布局容器传递同一绘制函数
       * @default 'self'
       */
      scope?: 'self' | 'subtree';
    }>;

/** 内置布局辅助框支持独立开关与着色的可视化图层名称 */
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

/** 传给 `createLayoutGuides` 的图层开关与配色配置 */
export type LayoutGuideOptions = Readonly<{
  /**
   * 未在 `layers` 中单独指定的图层的默认启停基准；`'all'` 默认全部开启，`'none'` 默认全部关闭
   * @default 'all'
   */
  base?: 'all' | 'none';
  /** 按图层单独覆写显示状态或颜色；`true` 启用并沿用容器主题色，`false` 隐藏该层，传入 `{ color }` 则启用并覆盖该层颜色 */
  layers?: Partial<Record<LayoutGuideLayer, boolean | Readonly<{ color: CssColorValue }>>>;
}>;
