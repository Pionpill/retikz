// TODO-动画系统重设计: 下个版本重新设计动画模型、轨道预设契约与跨后端播放机制

import type { IRAnimationOrigin, IRAnimationTrack } from './schemas';
import { AnimationProperty } from './schemas';

/** 动画预设的公共配置项，各预设会在此基础上提供各自的默认时长与缓动 */
export type AnimationPresetOptions = {
  /** 单次播放时长（毫秒）；省略时使用各预设默认值 */
  duration?: number;
  /** 首次播放前的延迟时长（毫秒） */
  delay?: number;
  /** 缓动函数，支持具名预设、cubic-bezier 四元组或自定义注册名；省略时使用各预设默认值 */
  easing?: IRAnimationTrack['easing'];
  /**
   * 动画触发方式
   * @default 'load'
   */
  trigger?: IRAnimationTrack['trigger'];
};

/** 合并动画预设的公共字段与预设默认值 */
const applyBase = (
  base: { duration: number; easing: NonNullable<IRAnimationTrack['easing']> },
  opts: AnimationPresetOptions,
): Pick<IRAnimationTrack, 'duration' | 'easing' | 'delay' | 'trigger'> => ({
  duration: opts.duration ?? base.duration,
  easing: opts.easing ?? base.easing,
  ...(opts.delay !== undefined ? { delay: opts.delay } : {}),
  ...(opts.trigger !== undefined ? { trigger: opts.trigger } : {}),
});

/**
 * 创建淡入动画轨道，将不透明度从 `0` 过渡到 `1`
 * @param opts 可选动画配置；默认时长 `400ms`、缓动 `'ease-out'`
 * @returns 可直接挂入 `animations` 的 `IRAnimationTrack`
 */
export const fadeIn = (opts: AnimationPresetOptions = {}): IRAnimationTrack => ({
  property: AnimationProperty.Opacity,
  keyframes: [
    { at: 0, value: 0 },
    { at: 1, value: 1 },
  ],
  ...applyBase({ duration: 400, easing: 'ease-out' }, opts),
});

/**
 * 创建描边绘制动画轨道，将路径绘制进度从 `0` 过渡到 `1`
 * @description 仅对带有描边的图形元素有效
 * @param opts 可选动画配置；默认时长 `600ms`、缓动 `'ease-in-out'`
 * @returns 可直接挂入 `animations` 的 `IRAnimationTrack`
 */
export const drawOn = (opts: AnimationPresetOptions = {}): IRAnimationTrack => ({
  property: AnimationProperty.PathDraw,
  keyframes: [
    { at: 0, value: 0 },
    { at: 1, value: 1 },
  ],
  ...applyBase({ duration: 600, easing: 'ease-in-out' }, opts),
});

/** `scaleIn` 缩放入场预设的配置项 */
export type ScaleInOptions = AnimationPresetOptions & {
  /**
   * 起始缩放倍率，末帧固定为 `1`
   * @default 0.8
   */
  from?: number;
  /** 缩放变换支点；省略时默认以元素几何中心为支点 */
  origin?: IRAnimationOrigin;
};

/**
 * 创建缩放入场动画轨道，将缩放倍率从 `from` 均匀过渡到 `1`
 * @param opts 可选配置；默认 `from: 0.8`、时长 `400ms`、缓动 `'ease-out'`
 * @returns 可直接挂入 `animations` 的 `IRAnimationTrack`
 */
export const scaleIn = (opts: ScaleInOptions = {}): IRAnimationTrack => ({
  property: AnimationProperty.Scale,
  keyframes: [
    { at: 0, value: opts.from ?? 0.8 },
    { at: 1, value: 1 },
  ],
  ...(opts.origin !== undefined ? { origin: opts.origin } : {}),
  ...applyBase({ duration: 400, easing: 'ease-out' }, opts),
});

/** `slideIn` 滑入预设的配置项 */
export type SlideInOptions = AnimationPresetOptions & {
  /**
   * 滑入方向轴
   * @default 'x'
   */
  axis?: 'x' | 'y';
  /**
   * 起始位移量，末帧固定归位到 `0`
   * @default -20
   */
  offset?: number;
};

/**
 * 创建滑入动画轨道，沿水平或垂直方向从 `offset` 平移至 `0`
 * @param opts 可选配置；默认沿 `'x'` 轴、起始位移 `-20`、时长 `400ms`、缓动 `'ease-out'`
 * @returns 可直接挂入 `animations` 的 `IRAnimationTrack`
 */
export const slideIn = (opts: SlideInOptions = {}): IRAnimationTrack => ({
  property: (opts.axis ?? 'x') === 'y' ? AnimationProperty.TranslateY : AnimationProperty.TranslateX,
  keyframes: [
    { at: 0, value: opts.offset ?? -20 },
    { at: 1, value: 0 },
  ],
  ...applyBase({ duration: 400, easing: 'ease-out' }, opts),
});

/** `colorShift` 变色预设的配置项 */
export type ColorShiftOptions = AnimationPresetOptions & {
  /** 起始颜色值 */
  from: string;
  /** 目标颜色值 */
  to: string;
  /**
   * 生效的颜色通道
   * @default 'fill'
   */
  channel?: 'fill' | 'stroke';
};

/**
 * 创建颜色过渡动画轨道，将填充或描边色从 `from` 过渡到 `to`
 * @description 渲染层按 OKLCH 空间执行颜色插值
 * @param opts 颜色起止值与可选动画配置；默认作用于 `'fill'` 通道、时长 `400ms`、缓动 `'ease-in-out'`
 * @returns 可直接挂入 `animations` 的 `IRAnimationTrack`
 */
export const colorShift = (opts: ColorShiftOptions): IRAnimationTrack => {
  return {
    property: (opts.channel ?? 'fill') === 'stroke' ? AnimationProperty.Stroke : AnimationProperty.Fill,
    keyframes: [
      { at: 0, value: opts.from },
      { at: 1, value: opts.to },
    ],
    ...applyBase({ duration: 400, easing: 'ease-in-out' }, opts),
  };
};

/** `cameraTo` 镜头过渡预设的配置项 */
export type CameraToOptions = AnimationPresetOptions & {
  /** 起始视口区域 `[x, y, width, height]` */
  from: [number, number, number, number];
  /** 目标视口区域 `[x, y, width, height]` */
  to: [number, number, number, number];
};

/**
 * 创建场景镜头过渡动画轨道，将根 `viewBox` 从 `from` 平滑移动到 `to`
 * @description 应挂在场景根级 `animations` 上使用
 * @param opts 起止视口区域与可选动画配置；默认时长 `800ms`、缓动 `'ease-in-out'`
 * @returns 可直接挂入场景根 `animations` 的 `IRAnimationTrack`
 */
export const cameraTo = (opts: CameraToOptions): IRAnimationTrack => {
  return {
    property: AnimationProperty.ViewBox,
    keyframes: [
      { at: 0, value: opts.from },
      { at: 1, value: opts.to },
    ],
    ...applyBase({ duration: 800, easing: 'ease-in-out' }, opts),
  };
};

/** `loop` 循环包装函数的配置项 */
export type LoopOptions = {
  /**
   * 循环次数
   * @default 'infinite'
   */
  iterations?: IRAnimationTrack['iterations'];
  /** 每次循环的播放方向（如 `'alternate'` 往返播放） */
  direction?: IRAnimationTrack['direction'];
};

/**
 * 为动画轨道叠加循环次数与播放方向，返回新轨道对象
 * @param track 原始动画轨道，不会被修改
 * @param opts 循环配置；默认无限循环（`'infinite'`）
 * @returns 叠加循环属性后的新 `IRAnimationTrack`
 */
export const loop = (track: IRAnimationTrack, opts: LoopOptions = {}): IRAnimationTrack => ({
  ...track,
  iterations: opts.iterations ?? 'infinite',
  ...(opts.direction !== undefined ? { direction: opts.direction } : {}),
});

/**
 * 为一组动画轨道按等差步长依次设置延迟，实现多元素错峰入场
 * @description 第 `i` 条轨道的延迟设为 `startMs + i * stepMs`，会覆盖各轨道原有的 `delay`，不修改输入数组与原轨道对象
 * @param tracks 待编排的动画轨道列表
 * @param stepMs 相邻轨道之间的延迟间隔（毫秒）
 * @param startMs 第一条轨道的起始延迟（毫秒），默认 `0`
 * @returns 设置好延迟的新动画轨道数组
 * @example
 * ```ts
 * import { fadeIn, stagger } from '@retikz/core';
 *
 * const [first, second, third] = stagger([fadeIn(), fadeIn(), fadeIn()], 120);
 * ```
 */
export const stagger = (
  tracks: ReadonlyArray<IRAnimationTrack>,
  stepMs: number,
  startMs = 0,
): Array<IRAnimationTrack> => tracks.map((track, index) => ({ ...track, delay: startMs + index * stepMs }));
