import type {
  InputFlexLayoutConfig,
  IRFlexLayoutItem,
  LayoutGuideInput,
  InputGridLayoutConfig,
  IRGridLayoutItem,
  InputOverlayLayoutConfig,
  IROverlayLayoutItem,
} from '@retikz/layout';
import type { InputChild } from '@retikz/vanilla';

/** 将布局子项 IR 中的 `child` 字段替换为 Vanilla 输入节点的辅助类型 */
type InputLayoutItem<TItem> = TItem extends unknown
  ? Omit<TItem, 'child'> & {
      /** 放入当前布局槽位的单个子图形输入（如节点、路径、作用域或嵌套嵌入组件） */
      child: InputChild;
    }
  : never;

/** 传给 `flexLayout` 的弹性布局子项配置，保留 `IRFlexLayoutItem` 的伸缩与对齐字段，并将 `child` 放宽为任意 Vanilla 子图形输入 */
export type InputFlexLayoutItem = InputLayoutItem<IRFlexLayoutItem>;

/** 传给 `gridLayout` 的网格布局子项配置，保留 `IRGridLayoutItem` 的行列定位与对齐字段，并将 `child` 放宽为任意 Vanilla 子图形输入 */
export type InputGridLayoutItem = InputLayoutItem<IRGridLayoutItem>;

/** 传给 `overlayLayout` 的叠放布局子项配置，保留 `IROverlayLayoutItem` 的定位、偏移与层级字段，并将 `child` 放宽为任意 Vanilla 子图形输入 */
export type InputOverlayLayoutItem = InputLayoutItem<IROverlayLayoutItem>;

/** 传给 `flexLayout` 的弹性布局容器配置，继承 `@retikz/layout` 的容器箱体、主轴方向、换行、间距与对齐选项，并支持辅助参考线与 Vanilla 子项输入 */
export type FlexLayoutOptions = Omit<InputFlexLayoutConfig, 'children'> & {
  /** 布局辅助参考线绘制配置；可直接传入绘制函数，或指定作用范围（默认仅作用于当前容器，设为 `'subtree'` 时同时覆盖后代布局） */
  guides?: LayoutGuideInput;
  /**
   * 按声明顺序排列的弹性布局直属子项列表
   * @default []
   */
  children?: ReadonlyArray<InputFlexLayoutItem>;
};

/** 传给 `gridLayout` 的网格布局容器配置，继承 `@retikz/layout` 的轨道定义、自动放置、重叠策略、间距与对齐选项，并支持辅助参考线与 Vanilla 子项输入 */
export type GridLayoutOptions = Omit<InputGridLayoutConfig, 'children'> & {
  /** 布局辅助参考线绘制配置；可直接传入绘制函数，或指定作用范围（默认仅作用于当前容器，设为 `'subtree'` 时同时覆盖后代布局） */
  guides?: LayoutGuideInput;
  /**
   * 按声明顺序排列的网格布局直属子项列表
   * @default []
   */
  children?: ReadonlyArray<InputGridLayoutItem>;
};

/** 传给 `overlayLayout` 的叠放布局容器配置，继承 `@retikz/layout` 的容器箱体与默认对齐选项，并支持辅助参考线与 Vanilla 子项输入 */
export type OverlayLayoutOptions = Omit<InputOverlayLayoutConfig, 'children'> & {
  /** 布局辅助参考线绘制配置；可直接传入绘制函数，或指定作用范围（默认仅作用于当前容器，设为 `'subtree'` 时同时覆盖后代布局） */
  guides?: LayoutGuideInput;
  /**
   * 按声明顺序排列的叠放布局直属子项列表
   * @default []
   */
  children?: ReadonlyArray<InputOverlayLayoutItem>;
};
