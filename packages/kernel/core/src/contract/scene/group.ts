import type { ClipFillRule } from '../../schemas';
import type { ScenePrimitiveBase } from './base';
import type { PathCommand } from './path';
import type { ScenePrimitive } from './scene';

/** 平移变换：沿 x 与 y 方向移动（绘图坐标单位） */
export type TranslateTransform = {
  /** 变换类型标识 */
  kind: 'translate';
  /** 水平位移 */
  x: number;
  /** 垂直位移（屏幕坐标系下正值向下） */
  y: number;
};

/** 旋转变换：按角度绕指定中心旋转，省略中心时绕原点 `(0, 0)` */
export type RotateTransform = {
  /** 变换类型标识 */
  kind: 'rotate';
  /** 旋转角度（度，屏幕坐标系下正值顺时针） */
  degrees: number;
  /**
   * 旋转中心横坐标
   * @default 0
   */
  cx?: number;
  /**
   * 旋转中心纵坐标
   * @default 0
   */
  cy?: number;
};

/** 缩放变换：支持等比与非等比缩放，省略 `y` 时与 `x` 相同 */
export type ScaleTransform = {
  /** 变换类型标识 */
  kind: 'scale';
  /** 水平缩放因子 */
  x: number;
  /**
   * 垂直缩放因子；省略时与 `x` 相等（等比缩放）
   * @default x
   */
  y?: number;
};

/**
 * 分组的结构化变换联合类型
 * @description 按数组顺序依次应用，与 SVG `transform` 列表语义一致
 */
export type Transform = TranslateTransform | RotateTransform | ScaleTransform;

/** 渲染器、边界计算与命中测试共享的规范裁剪路径 */
export type SceneClipPath = {
  /** 按子路径顺序排列的结构化路径命令 */
  commands: Array<PathCommand>;
  /** 裁剪路径使用的填充规则 */
  fillRule: ClipFillRule;
};

/** 由 `GroupPrimitive` 引用的具名场景裁剪资源 */
export type ClipResource = {
  /** 资源类别标识 */
  kind: 'clip';
  /** 供分组图元引用的资源标识 */
  id: string;
  /** 渲染无关的完整裁剪路径 */
  path: SceneClipPath;
};

/** 分组图元的子图元、变换与裁剪引用 */
export type GroupPrimitiveContent = {
  /**
   * 结构化变换序列，按数组顺序应用；省略或空数组表示无变换
   * @default []
   */
  transforms?: Array<Transform>;
  /**
   * 裁剪资源 ID，指向 `Scene.resources.clips` 中的裁剪路径
   * @description 裁剪区域坐标定义在该分组的局部坐标系中（与 `children` 同坐标系）；省略表示不裁剪
   */
  clipRef?: string;
  /** 组内子图元列表 */
  children: Array<ScenePrimitive>;
};

/** 分组图元：将若干子图元组合并应用统一的变换与裁剪 */
export type GroupPrimitive = ScenePrimitiveBase &
  GroupPrimitiveContent & {
    /** 图元类型标识 */
    type: 'group';
  };
