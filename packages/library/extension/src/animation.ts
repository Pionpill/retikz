import type { AnimationPresetOptions, IRAnimationOrigin, IRAnimationTrack, ScaleInOptions } from '@retikz/core';
import { AnimationProperty, scaleIn } from '@retikz/core';

/**
 * 合并动画轨道的公共时间与触发配置
 * @description `duration` 与 `easing` 优先使用调用方覆盖值，未提供时回退到预设默认值；`delay` 与 `trigger` 仅在显式提供时写入返回对象
 * @param base 预设默认的持续时长与缓动函数
 * @param opts 调用方传入的公共动画选项
 * @returns 合并后的公共轨道配置字段
 */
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
 * 创建从零尺寸放大至原始大小的入场动画轨道
 * @description 等价于将 `scaleIn` 的起始缩放比例 `from` 固定为 `0`，其余时间与支点配置直接透传
 * @param opts 除 `from` 外的缩放动画选项，默认为空对象
 * @returns 整体缩放动画轨道
 */
export const grow = (opts: Omit<ScaleInOptions, 'from'> = {}): IRAnimationTrack => scaleIn({ ...opts, from: 0 });

/** 控制从基线向上展开动画的时间配置与缩放支点 */
export type GrowUpOptions = AnimationPresetOptions & {
  /**
   * 纵向缩放的基准支点
   * @description 设为底边中点时，图元会紧贴基线向上展开
   * @default 'bottom'
   */
  origin?: IRAnimationOrigin;
};

/**
 * 创建从基线向上展开的纵向缩放动画轨道
 * @description 动画过程中将纵向缩放比例 `scaleY` 从 `0` 过渡到 `1`，默认以底边中点为支点、持续 `500` 毫秒并采用 `ease-out` 缓动，常用于柱状图等自底向上的入场效果
 * @param opts 展开动画的时间配置与缩放支点，默认为空对象
 * @returns 纵向缩放动画轨道
 */
export const growUp = (opts: GrowUpOptions = {}): IRAnimationTrack => ({
  property: AnimationProperty.ScaleY,
  keyframes: [
    { at: 0, value: 0 },
    { at: 1, value: 1 },
  ],
  origin: opts.origin ?? 'bottom',
  ...applyBase({ duration: 500, easing: 'ease-out' }, opts),
});

/** 控制脉冲缩放动画的时间配置、峰值倍率与缩放支点 */
export type PulseOptions = AnimationPresetOptions & {
  /**
   * 脉冲中段达到的最大缩放倍率
   * @default 1.1
   */
  peak?: number;
  /** 缩放基准支点；省略时沿用图元几何中心 */
  origin?: IRAnimationOrigin;
};

/**
 * 创建周期性放大后回弹的脉冲动画轨道
 * @description 每个周期内将整体缩放比例从 `1` 放大至峰值倍率后再恢复为 `1` 并无限循环，默认单周期时长 `1000` 毫秒、峰值倍率 `1.1` 并采用 `ease-in-out` 缓动，常用于心跳或视觉强调
 * @param opts 脉冲动画的时间配置、峰值倍率与缩放支点，默认为空对象
 * @returns 无限循环的缩放动画轨道
 */
export const pulse = (opts: PulseOptions = {}): IRAnimationTrack => ({
  property: AnimationProperty.Scale,
  keyframes: [
    { at: 0, value: 1 },
    { at: 0.5, value: opts.peak ?? 1.1 },
    { at: 1, value: 1 },
  ],
  iterations: 'infinite',
  ...(opts.origin !== undefined ? { origin: opts.origin } : {}),
  ...applyBase({ duration: 1000, easing: 'ease-in-out' }, opts),
});

/** 控制持续匀速旋转动画的时间配置与旋转支点 */
export type SpinOptions = AnimationPresetOptions & {
  /** 旋转基准支点；省略时沿用图元几何中心 */
  origin?: IRAnimationOrigin;
};

/**
 * 创建持续匀速旋转的动画轨道
 * @description 将旋转角度从 `0` 度匀速旋转至 `360` 度并无限循环，默认单圈时长 `1000` 毫秒并采用 `linear` 缓动，常用于加载指示器
 * @param opts 旋转动画的时间配置与旋转支点，默认为空对象
 * @returns 无限循环的旋转动画轨道
 */
export const spin = (opts: SpinOptions = {}): IRAnimationTrack => ({
  property: AnimationProperty.Rotate,
  keyframes: [
    { at: 0, value: 0 },
    { at: 1, value: 360 },
  ],
  iterations: 'infinite',
  ...(opts.origin !== undefined ? { origin: opts.origin } : {}),
  ...applyBase({ duration: 1000, easing: 'linear' }, opts),
});

/** 控制短暂闪烁强调动画的时间配置、最低不透明度与重复次数 */
export type FlashOptions = AnimationPresetOptions & {
  /**
   * 闪烁中段达到的最低不透明度
   * @default 0
   */
  dim?: number;
  /**
   * 闪烁重复次数
   * @default 2
   */
  iterations?: IRAnimationTrack['iterations'];
};

/**
 * 创建短暂闪烁的强调动画轨道
 * @description 每个周期内将不透明度从 `1` 降至谷值后再恢复至完全可见，默认单周期时长 `300` 毫秒、谷值 `0`、重复 `2` 次并采用 `ease-in-out` 缓动，动画结束时保持完整可见
 * @param opts 闪烁动画的时间配置、最低不透明度与重复次数，默认为空对象
 * @returns 不透明度闪烁动画轨道
 */
export const flash = (opts: FlashOptions = {}): IRAnimationTrack => ({
  property: AnimationProperty.Opacity,
  keyframes: [
    { at: 0, value: 1 },
    { at: 0.5, value: opts.dim ?? 0 },
    { at: 1, value: 1 },
  ],
  iterations: opts.iterations ?? 2,
  ...applyBase({ duration: 300, easing: 'ease-in-out' }, opts),
});

/** 控制持续周期闪烁动画的时间配置、最低不透明度与循环次数 */
export type BlinkOptions = AnimationPresetOptions & {
  /**
   * 闪烁中段达到的最低不透明度
   * @default 0
   */
  dim?: number;
  /**
   * 闪烁循环次数
   * @default 'infinite'
   */
  iterations?: IRAnimationTrack['iterations'];
};

/**
 * 创建持续周期闪烁的动画轨道
 * @description 每个周期内将不透明度从 `1` 降至谷值后再恢复至 `1`，默认单周期时长 `800` 毫秒、谷值 `0`、无限循环并采用 `ease-in-out` 缓动
 * @param opts 闪烁动画的时间配置、最低不透明度与循环次数，默认为空对象
 * @returns 周期性不透明度动画轨道
 */
export const blink = (opts: BlinkOptions = {}): IRAnimationTrack => ({
  property: AnimationProperty.Opacity,
  keyframes: [
    { at: 0, value: 1 },
    { at: 0.5, value: opts.dim ?? 0 },
    { at: 1, value: 1 },
  ],
  iterations: opts.iterations ?? 'infinite',
  ...applyBase({ duration: 800, easing: 'ease-in-out' }, opts),
});

/** 控制左右摆动强调动画的时间配置、摆幅角度、旋转支点与重复次数 */
export type WiggleOptions = AnimationPresetOptions & {
  /**
   * 单侧最大摆动角度，单位为度
   * @default 5
   */
  angle?: number;
  /** 旋转基准支点；省略时沿用图元几何中心 */
  origin?: IRAnimationOrigin;
  /**
   * 摆动重复次数
   * @default 3
   */
  iterations?: IRAnimationTrack['iterations'];
};

/**
 * 创建左右来回摆动的抖动强调动画轨道
 * @description 每个周期内围绕支点依次正向偏转、反向偏转、再次正向偏转后回到 `0` 度，默认单周期时长 `400` 毫秒、摆幅 `5` 度、重复 `3` 次并采用 `ease-in-out` 缓动，动画结束时恢复无旋转状态
 * @param opts 抖动动画的时间配置、摆幅角度、旋转支点与重复次数，默认为空对象
 * @returns 旋转摆动动画轨道
 */
export const wiggle = (opts: WiggleOptions = {}): IRAnimationTrack => {
  const angle = opts.angle ?? 5;
  return {
    property: AnimationProperty.Rotate,
    keyframes: [
      { at: 0, value: 0 },
      { at: 0.25, value: angle },
      { at: 0.5, value: -angle },
      { at: 0.75, value: angle },
      { at: 1, value: 0 },
    ],
    iterations: opts.iterations ?? 3,
    ...(opts.origin !== undefined ? { origin: opts.origin } : {}),
    ...applyBase({ duration: 400, easing: 'ease-in-out' }, opts),
  };
};
