import type { ValueOf } from '@retikz/foundation';
import {
  NormalizedFractionSchema,
  NonBlankStringSchema,
  PositiveNumberSchema,
  NonNegativeNumberSchema,
} from '@retikz/foundation';
import { union, tuple, number, strictObject, discriminatedUnion, enum as zodEnum, array, literal } from 'zod';
import type { infer as ZodInfer, ZodType } from 'zod';

import { CenterAnchor, Anchor } from '../../shared';
import { OpacitySchema, CssColorSchema } from '../style/color';
import { StrokeWidthSchema, StrokeDashOffsetSchema } from '../style/graphic';

/**
 * 内置可动画属性通道
 * @description `viewBox` 仅可用于场景根级动画（控制镜头）；`pathDraw` 表示 `[0, 1]` 路径绘制进度；`scale` 为均匀缩放，`scaleX` / `scaleY` 为单轴缩放；变换类通道（`scale`、`scaleX`、`scaleY`、`rotate`）的支点由轨道级 `origin` 指定，默认取元素几何中心
 */
export const AnimationProperty = {
  Opacity: 'opacity',
  FillOpacity: 'fillOpacity',
  StrokeOpacity: 'strokeOpacity',
  DashOffset: 'dashOffset',
  Fill: 'fill',
  Stroke: 'stroke',
  StrokeWidth: 'strokeWidth',
  TranslateX: 'translateX',
  TranslateY: 'translateY',
  Rotate: 'rotate',
  Scale: 'scale',
  ScaleX: 'scaleX',
  ScaleY: 'scaleY',
  PathDraw: 'pathDraw',
  ViewBox: 'viewBox',
} as const;

/** 具名缓动预设（与 CSS 缓动关键字一致）；轨道或关键帧也可使用三次贝塞尔四元组 */
export const AnimationEasing = {
  Linear: 'linear',
  Ease: 'ease',
  EaseIn: 'ease-in',
  EaseOut: 'ease-out',
  EaseInOut: 'ease-in-out',
} as const;

/** 每次迭代的播放方向（与 Web Animations / CSS `animation-direction` 语义一致） */
export const AnimationDirection = {
  Normal: 'normal',
  Reverse: 'reverse',
  Alternate: 'alternate',
  AlternateReverse: 'alternate-reverse',
} as const;

/** 动画活动区间外的取值保持方式（与 Web Animations / CSS `animation-fill-mode` 语义一致） */
export const AnimationFill = {
  None: 'none',
  Forwards: 'forwards',
  Backwards: 'backwards',
  Both: 'both',
} as const;

/** 内置动画播放触发方式关键字 */
export const AnimationTrigger = { Load: 'load', Visible: 'visible', Manual: 'manual' } as const;

/** 内置可动画属性通道名联合 */
export type AnimationProperty = ValueOf<typeof AnimationProperty>;

/** 缓动预设名联合 */
export type AnimationEasing = ValueOf<typeof AnimationEasing>;

/** 播放方向名联合 */
export type AnimationDirection = ValueOf<typeof AnimationDirection>;

/** 填充模式名联合 */
export type AnimationFill = ValueOf<typeof AnimationFill>;

/** 触发器关键字联合（不含 { onEvent } 对象形态） */
export type AnimationTrigger = ValueOf<typeof AnimationTrigger>;

/** 校验缓动曲线名称或三次贝塞尔控制点四元组 */
export const EasingSchema = union([
  zodEnum(AnimationEasing),
  tuple([NormalizedFractionSchema, number(), NormalizedFractionSchema, number()]),
]).describe(
  'Easing curve: built-in easing name or cubic-bezier tuple [x1, y1, x2, y2]. Omitted fields use linear easing.',
);

/** 校验镜头位置与正数宽高 */
const animationViewBoxSchema = tuple([number(), number(), PositiveNumberSchema, PositiveNumberSchema]);

/** 校验归一化时间点上的绝对属性值及到下一帧的可选缓动 */
export const KeyframeSchema = strictObject({
  at: NormalizedFractionSchema.describe(
    'Normalized keyframe time. Keyframes in one track must be sorted by this field.',
  ),
  value: union([number(), CssColorSchema, animationViewBoxSchema]).describe(
    'Absolute property value at this keyframe. Value types are refined by the animation property.',
  ),
  easing: EasingSchema.optional().describe(
    'Easing from this keyframe to the next. Overrides track-level easing for that segment.',
  ),
});

/** 校验通过运行时事件名称启动播放的触发描述 */
export const EventTriggerSchema = strictObject({
  onEvent: NonBlankStringSchema.describe('Runtime event name that starts playback. Only the event name enters the IR.'),
});

/** 校验加载、可见、手动或命名事件触发方式 */
export const TriggerSchema = union([zodEnum(AnimationTrigger), EventTriggerSchema]).describe(
  'Starts on load unless another trigger is specified.',
);

/** 校验变换动画使用的命名锚点或元素局部坐标原点 */
export const OriginSchema = union([
  zodEnum({ ...CenterAnchor, ...Anchor }).describe(
    'Named transform pivot using the canonical node anchor vocabulary, resolved against the animated element.',
  ),
  tuple([number(), number()]).describe('Explicit transform pivot in element-local coordinates [x, y].'),
]).describe(
  'Transform pivot for scale, scaleX, scaleY, and rotate. Non-transform properties ignore it; omitted fields use the element center.',
);

/** 动画轨道共享的时序与触发配置 */
const animationTimingSchema = strictObject({
  duration: PositiveNumberSchema.describe('Duration of one animation iteration in milliseconds.'),
  delay: NonNegativeNumberSchema.optional().describe('Time before playback, in milliseconds.'),
  easing: EasingSchema.optional().describe(
    'Default easing for keyframe segments without keyframe-level easing. Omitted fields use linear easing.',
  ),
  iterations: union([PositiveNumberSchema, literal('infinite')])
    .optional()
    .describe('Defaults to one iteration.'),
  direction: zodEnum(AnimationDirection)
    .optional()
    .describe('Playback direction for each iteration. Omitted fields use normal.'),
  fill: zodEnum(AnimationFill)
    .optional()
    .describe(
      'Value mode outside the active interval. Omitted fields use forwards so static rendering matches the settled value.',
    ),
  trigger: TriggerSchema.optional().describe('Playback trigger. Omitted fields use load.'),
  origin: OriginSchema.optional().describe('Only affects scale and rotation; defaults to the element center.'),
});

/** 组合属性和值约束，保留属性与关键帧的类型关联 */
const createAnimationTrackSchema = <TProperty extends ZodType, TValue extends ZodType>(
  property: TProperty,
  value: TValue,
) =>
  strictObject({
    ...animationTimingSchema.shape,
    property: property.describe('Animation property that determines the keyframe value type and range.'),
    keyframes: array(KeyframeSchema.extend({ value }))
      .min(1)
      .refine(frames => frames.every((frame, index) => index === 0 || frame.at >= frames[index - 1].at), {
        message: 'keyframes must be sorted ascending by `at`',
      })
      .describe('Ordered keyframes with absolute values matching the animation property.'),
  });

/** 校验属性对应的关键帧值及轨道时序 */
export const AnimationTrackSchema = discriminatedUnion('property', [
  createAnimationTrackSchema(
    zodEnum([
      AnimationProperty.Opacity,
      AnimationProperty.FillOpacity,
      AnimationProperty.StrokeOpacity,
      AnimationProperty.PathDraw,
    ]),
    OpacitySchema,
  ),
  createAnimationTrackSchema(literal(AnimationProperty.StrokeWidth), StrokeWidthSchema),
  createAnimationTrackSchema(literal(AnimationProperty.DashOffset), StrokeDashOffsetSchema),
  createAnimationTrackSchema(zodEnum([AnimationProperty.Fill, AnimationProperty.Stroke]), CssColorSchema),
  createAnimationTrackSchema(
    zodEnum([
      AnimationProperty.TranslateX,
      AnimationProperty.TranslateY,
      AnimationProperty.Rotate,
      AnimationProperty.Scale,
      AnimationProperty.ScaleX,
      AnimationProperty.ScaleY,
    ]),
    number(),
  ),
  createAnimationTrackSchema(literal(AnimationProperty.ViewBox), animationViewBoxSchema),
]).describe('Declarative animation track with property-specific keyframe values and shared timing.');

/** 渲染无关、可 JSON 序列化的时间轴动画轨道；关键帧使用绝对属性值 */
export type IRAnimationTrack = ZodInfer<typeof AnimationTrackSchema>;

/** 单个动画关键帧 */
export type IRKeyframe = ZodInfer<typeof KeyframeSchema>;

/** 变换动画支点（命名锚点或元素局部坐标点）；用于缩放与旋转动画，省略时取元素几何中心 */
export type IRAnimationOrigin = ZodInfer<typeof OriginSchema>;
