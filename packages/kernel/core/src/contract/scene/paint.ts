import type { IRPaint } from '../../schemas';
import type { ScenePrimitive } from './scene';

/**
 * paint 属性取值词汇表（可用于 fill / stroke，不绑定单一属性）
 * @description 渲染无关：`string` 表示纯色，`resourceRef` 指向 `Scene.resources.paints`，`contextStroke` 继承所在元素描边
 */
export type PaintValue =
  | string
  | {
      /** 资源引用或继承宿主描边的绘制值判别 */
      kind: 'resourceRef';
      /** 当前绘制值引用的场景资源标识 */
      id: string;
    }
  | {
      /** 资源引用或继承宿主描边的绘制值判别 */
      kind: 'contextStroke';
    };

/**
 * 已解析的填充图案单元（tile）
 * @description 描述重复周期、可选底色、旋转角与局部重复图元，为纯 JSON 数据
 */
export type CompiledPatternTile = {
  /** 图案重复周期（绘图坐标单位），默认 `8` */
  size: number;
  /** 单元背景填充色（CSS 颜色字符串）；省略表示背景透明 */
  background?: string;
  /**
   * 整体旋转角度（度）
   * @default 0
   */
  rotation?: number;
  /** 局部单元坐标系下的场景图元，共享所属场景的资源表 */
  motif: Array<ScenePrimitive>;
};

/** 绘制资源的分类与标识 */
type PaintResourceBase = {
  /** 标识场景绘制资源 */
  kind: 'paint';
  /** 供填充或描边引用的资源标识 */
  id: string;
};

/** 线性、径向或锥形渐变资源 */
export type GradientResource = PaintResourceBase & {
  /** 渐变绘制声明 */
  spec: Extract<IRPaint, { kind: 'linearGradient' | 'radialGradient' | 'conicGradient' }>;
};

/** 已编译局部图元的图案资源 */
export type PatternResource = PaintResourceBase & {
  /** 图案绘制声明 */
  spec: Extract<IRPaint, { kind: 'pattern' }>;
  /** 已解析的图案周期与局部图元 */
  tile: CompiledPatternTile;
};

/** 图像绘制资源 */
export type ImageResource = PaintResourceBase & {
  /** 图像来源与适配方式 */
  spec: Extract<IRPaint, { kind: 'image' }>;
};

/** 供图元填充或描边引用的渐变、图案或图像资源 */
export type PaintResource = GradientResource | PatternResource | ImageResource;
