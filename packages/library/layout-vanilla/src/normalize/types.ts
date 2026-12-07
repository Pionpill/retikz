import type {
  InputFlexLayoutConfig,
  InputFlexLayoutItemConfig,
  LayoutGuides,
  InputGridLayoutConfig,
  InputGridLayoutItemConfig,
  InputOverlayLayoutConfig,
  InputOverlayLayoutItemConfig,
} from '@retikz/layout';
import type { InputChild } from '@retikz/vanilla';

/** 在根 Scene traversal 中归一化 child 的 Vanilla Layout item */
type InputLayoutItem<TItem> = TItem extends unknown
  ? Omit<TItem, 'child'> & {
      /** 直属布局 child 的作者侧输入 */
      child: InputChild;
    }
  : never;

/** Vanilla FlexLayout item 输入 */
export type InputFlexLayoutItem = InputLayoutItem<InputFlexLayoutItemConfig>;

/** Vanilla GridLayout item 输入 */
export type InputGridLayoutItem = InputLayoutItem<InputGridLayoutItemConfig>;

/** Vanilla OverlayLayout item 输入 */
export type InputOverlayLayoutItem = InputLayoutItem<InputOverlayLayoutItemConfig>;

/** Vanilla FlexLayout authoring 输入 */
export type FlexLayoutOptions = Omit<InputFlexLayoutConfig, 'children'> & {
  /** 当前实例的运行时辅助绘制投影 */
  guides?: LayoutGuides;
  /** 作者声明的直属子项，省略时按空列表处理
   * @default []
   */
  children?: ReadonlyArray<InputFlexLayoutItem>;
};

/** Vanilla GridLayout authoring 输入 */
export type GridLayoutOptions = Omit<InputGridLayoutConfig, 'children'> & {
  /** 当前实例的运行时辅助绘制投影 */
  guides?: LayoutGuides;
  /** 作者声明的直属子项，省略时按空列表处理
   * @default []
   */
  children?: ReadonlyArray<InputGridLayoutItem>;
};

/** Vanilla OverlayLayout authoring 输入 */
export type OverlayLayoutOptions = Omit<InputOverlayLayoutConfig, 'children'> & {
  /** 当前实例的运行时辅助绘制投影 */
  guides?: LayoutGuides;
  /** 作者声明的直属子项，省略时按空列表处理
   * @default []
   */
  children?: ReadonlyArray<InputOverlayLayoutItem>;
};
