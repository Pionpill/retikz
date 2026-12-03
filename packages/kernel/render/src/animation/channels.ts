import type { IRAnimationOrigin, IRAnimationTrack, ScenePrimitive } from '@retikz/core';
import { Anchor, AnimationProperty, CenterAnchor } from '@retikz/core';

/** transform 类通道（落 transform，需支点 origin） */
const TRANSFORM_PROPERTIES = new Set<string>([
  AnimationProperty.TranslateX,
  AnimationProperty.TranslateY,
  AnimationProperty.Rotate,
  AnimationProperty.Scale,
  AnimationProperty.ScaleX,
  AnimationProperty.ScaleY,
]);

/** 通道分类：css 直属 / transform / pathDraw 揭示 / viewBox 镜头 */
export type PropertyClass = 'css' | 'transform' | 'pathDraw' | 'viewBox';

/** 把 property 名归类 */
export const classifyProperty = (property: IRAnimationTrack['property']): PropertyClass => {
  if (TRANSFORM_PROPERTIES.has(property)) return 'transform';
  if (property === AnimationProperty.PathDraw) return 'pathDraw';
  if (property === AnimationProperty.ViewBox) return 'viewBox';
  return 'css';
};

/** 计算矩形或椭圆图元的轴对齐包围盒（绘图坐标单位）；其余图元返回 `undefined` */
const primBBox = (prim: ScenePrimitive): { x: number; y: number; w: number; h: number } | undefined => {
  if (prim.type === 'rect') return { x: prim.x, y: prim.y, w: prim.width, h: prim.height };
  if (prim.type === 'ellipse') return { x: prim.cx - prim.rx, y: prim.cy - prim.ry, w: 2 * prim.rx, h: 2 * prim.ry };
  return undefined;
};

/** 将中心或八方位锚点名称换算为包围盒上的坐标点 */
const anchorOnBBox = (
  name: string,
  bbox: { x: number; y: number; w: number; h: number },
): [number, number] | undefined => {
  const cx = bbox.x + bbox.w / 2;
  const cy = bbox.y + bbox.h / 2;
  const left = bbox.x;
  const right = bbox.x + bbox.w;
  const top = bbox.y;
  const bottom = bbox.y + bbox.h;

  switch (name) {
    case CenterAnchor.Center:
      return [cx, cy];
    case Anchor.Top:
      return [cx, top];
    case Anchor.Bottom:
      return [cx, bottom];
    case Anchor.Right:
      return [right, cy];
    case Anchor.Left:
      return [left, cy];
    case Anchor.TopRight:
      return [right, top];
    case Anchor.TopLeft:
      return [left, top];
    case Anchor.BottomRight:
      return [right, bottom];
    case Anchor.BottomLeft:
      return [left, bottom];
    default:
      return undefined;
  }
};

/**
 * 将变换动画支点解析为绘图坐标系中的坐标点（供缩放与旋转动画使用）
 * @description 坐标元组 `[x, y]` 直接使用；命名锚点换算为矩形或椭圆的包围盒对应点；省略时取几何中心。对于无直接几何尺寸的图元或无法识别的锚点返回 `undefined`，由各渲染后端使用默认支点
 * @param prim 目标场景图元
 * @param origin 动画轨道配置的支点
 * @returns 解析后的二维坐标；无法解析时返回 `undefined`
 */
export const resolveTransformOrigin = (
  prim: ScenePrimitive,
  origin: IRAnimationOrigin | undefined,
): [number, number] | undefined => {
  if (Array.isArray(origin)) return [origin[0], origin[1]];

  const bbox = primBBox(prim);
  if (!bbox) return undefined;
  if (origin === undefined) return [bbox.x + bbox.w / 2, bbox.y + bbox.h / 2];

  return anchorOnBBox(origin, bbox);
};

/** prim 是否带描边（pathDraw 揭示需描边） */
const primHasStroke = (prim: ScenePrimitive): boolean =>
  'stroke' in prim && prim.stroke !== undefined && prim.stroke !== 'none';

/**
 * track 是否「自动播放」触发器（`load` / 缺省）
 * @description Canvas 后端按 trigger 过滤：rAF 共享时钟只施加 auto track；`visible` / `manual` / `{onEvent}`
 *   不被自动播（否则同元素的 manual track 会随 load track 一起跑，违 trigger 语义）。SVG 后端按元素 DOM
 *   逐 track 接 WAAPI / IO，不走本判定。Canvas 的 visible/manual/onEvent 通过 per-id 虚拟时钟激活
 */
export const isAutoplayTrigger = (track: IRAnimationTrack): boolean =>
  track.trigger === undefined || track.trigger === 'load';

/** 返回动画目标不适用或通道冲突的原因 */
export const animationSkipReason = (prim: ScenePrimitive, track: IRAnimationTrack): string | undefined => {
  const property = track.property;
  if (property === 'viewBox') return 'viewBox is scene-root only';
  if (property === 'pathDraw') return primHasStroke(prim) ? undefined : 'pathDraw requires a stroked element';
  if (property === 'dashOffset' && primHasStroke(prim) && prim.animations?.some(item => item.property === 'pathDraw'))
    return 'dashOffset conflicts with pathDraw; pathDraw takes priority';
  if (classifyProperty(property) === 'transform' || property === 'opacity') return undefined;
  if (prim.type === 'group') return `group property "${property}" cannot be inherited by children`;
  if (prim.type === 'text' && property !== 'fill') return `${property} is not supported on ${prim.type} primitives`;
  return undefined;
};
