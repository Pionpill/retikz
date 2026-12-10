import type { IRAnimationTrack, Scene } from '@retikz/core';

import { visitSceneAnimations } from '../_shared';
import { bindWaapiDescriptorElements } from './binding';
import { isAutoplayTrigger } from './channels';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** 可能缺席的运行时全局（SSR / 老浏览器）：lib.dom 把它们类型成必有，这里显式放宽成可选以正确降级 */
type OptionalGlobals = {
  requestAnimationFrame?: (callback: () => void) => number;
  cancelAnimationFrame?: (id: number) => void;
  matchMedia?: (
    query: string,
  ) =>
    | (Pick<MediaQueryList, 'matches'> & Partial<Pick<MediaQueryList, 'addEventListener' | 'removeEventListener'>>)
    | null;
  performance?: { now?: () => number };
};

/** rAF 注册返回前后共享的 frame ownership */
type ClockFrameRegistration = {
  /** rAF 返回的 handle；注册尚未返回时为 null */
  id: number | null;
  /** callback 是否已经同步或异步消费该 frame */
  consumed: boolean;
};

/** 播放控制句柄（manual trigger / runtime 暴露给调用方） */
export type AnimationControls = {
  /** 开始 / 继续播放 */
  play: () => void;
  /** 暂停（保留当前时刻） */
  pause: () => void;
  /** 跳到指定时刻（毫秒）并渲染该帧 */
  seek: (timeMs: number) => void;
  /** 停止并释放（rAF / observer / listener） */
  dispose: () => void;
  /** 当前时刻（毫秒） */
  readonly time: number;
  /** 是否在播放 */
  readonly running: boolean;
};

/** 基于 `requestAnimationFrame` 的共享动画时钟配置 */
export type ClockOptions = {
  /** 每帧渲染回调，接收当前绝对时间（毫秒） */
  onFrame: (timeMs: number) => void;
  /** 有限总时长（毫秒），到达末尾后停止在末帧；`null` 或 `Infinity` 表示持续播放 */
  durationMs?: number | null;
  /**
   * 是否在创建时立即开始播放
   * @default false
   */
  autoplay?: boolean;
};

/**
 * 读取当前运行时全局，避免在测试或嵌入宿主替换 `matchMedia` / rAF 后保留模块加载时的旧引用
 * @description 浏览器生产环境中 `globalThis` 恒定；延迟读取仅让 SSR 降级与测试 stub 保持同一语义
 */
const environment = (): OptionalGlobals => globalThis;

const now = (): number => environment().performance?.now?.() ?? 0;

/** 收集 scene 全部 track（元素级 + 根镜头） */
const collectTracks = (scene: Scene): Array<IRAnimationTrack> => {
  const out: Array<IRAnimationTrack> = [...scene.animations];

  visitSceneAnimations(scene, primitive => {
    if (primitive.animations) out.push(...primitive.animations);
  });

  return out;
};

/** 计算单条动画轨道的结束时刻（毫秒）；无限循环返回 `Infinity` */
const trackEndMs = (track: IRAnimationTrack): number => {
  const iterations = track.iterations === 'infinite' ? Infinity : (track.iterations ?? 1);
  return (track.delay ?? 0) + track.duration * iterations;
};

/**
 * 创建场景级共享动画时钟，每帧驱动 `onFrame`，到达有限时长末尾时停在末帧
 * @description 在无 `requestAnimationFrame` 环境（如 SSR）中退化为只渲染单帧；所有轨道共享同一时钟，各轨道延迟在求值阶段独立偏移
 * @param options 时钟回调、时长与自动播放配置
 * @returns 动画播放控制句柄
 */
export const createClock = (options: ClockOptions): AnimationControls => {
  const { requestAnimationFrame: raf, cancelAnimationFrame: caf } = environment();
  const finiteEnd = options.durationMs != null && Number.isFinite(options.durationMs) ? options.durationMs : undefined;
  let running = false;

  /** 当前待执行 frame 的注册所有权；id 发布前也可被同步 cleanup 关闭 gate */
  let frameRegistration: ClockFrameRegistration | null = null;
  let stopping = false;
  let frameCancellationInProgress = false;
  let cleanupStarted = false;
  let cleanupInProgress = false;
  let stamp = 0;
  let baseTime = 0;
  let currentTime = 0;

  /** 外部 frame callback 返回后重新读取 clock gate */
  const isRunning = (): boolean => running && !cleanupStarted;

  /** 外部 rAF 注册返回后重新读取当前 registration 的发布资格 */
  const canPublishFrame = (registration: ClockFrameRegistration): boolean =>
    running && !stopping && !cleanupStarted && frameRegistration === registration;

  /** cancel 失败返回后判断同步消费的 frame 是否需要恢复推进链 */
  const shouldRestoreFrame = (registration: ClockFrameRegistration | null): boolean =>
    registration?.consumed === true && frameRegistration === null && running && !cleanupStarted;

  /** 取消已发布 handle；失败时保留 registration 供后续 dispose 重试 */
  const cancelFrameRegistration = (registration: ClockFrameRegistration | null): void => {
    const frame = registration?.id;
    if (frame === null || frame === undefined) return;
    if (!caf) {
      if (frameRegistration === registration) frameRegistration = null;
      return;
    }

    if (frameCancellationInProgress) return;

    frameCancellationInProgress = true;

    try {
      caf(frame);
      if (frameRegistration === registration) frameRegistration = null;
    } finally {
      frameCancellationInProgress = false;
    }
  };

  const tick = (): void => {
    if (!running || stopping || cleanupStarted) return;

    currentTime = baseTime + (now() - stamp);
    if (finiteEnd !== undefined && currentTime >= finiteEnd) {
      currentTime = finiteEnd;
      options.onFrame(currentTime);
      running = false;

      return;
    }

    options.onFrame(currentTime);
    if (isRunning()) scheduleFrame();
  };

  /** 注册下一帧，并在同步重入关闭 gate 后接管返回 handle 的清理 */
  const scheduleFrame = (): void => {
    if (!raf || !running || stopping) return;

    const registration: ClockFrameRegistration = { id: null, consumed: false };
    frameRegistration = registration;
    const frame = raf(() => {
      registration.consumed = true;
      if (frameRegistration === registration) frameRegistration = null;
      tick();
    });
    registration.id = frame;
    if (registration.consumed) return;
    if (canPublishFrame(registration)) return;

    cancelFrameRegistration(registration);
  };

  const play = (): void => {
    if (running || cleanupStarted) return;
    if (!raf) {
      // 无 rAF：直接定格末帧（有限）/ 起点
      options.onFrame(finiteEnd ?? 0);
      return;
    }

    running = true;
    stamp = now();
    scheduleFrame();
  };

  const pause = (): void => {
    if (!running || stopping || cleanupStarted) return;

    const registration = frameRegistration;
    let cancellationFailed = false;
    let cancellationCause: unknown;
    stopping = true;

    try {
      cancelFrameRegistration(registration);
      running = false;
      baseTime = currentTime;
    } catch (cause) {
      cancellationFailed = true;
      cancellationCause = cause;
    } finally {
      stopping = false;
    }

    if (!cancellationFailed) return;
    if (shouldRestoreFrame(registration)) scheduleFrame();
    throw cancellationCause;
  };

  const seek = (timeMs: number): void => {
    if (cleanupStarted) return;

    baseTime = timeMs;
    currentTime = timeMs;
    stamp = now();
    options.onFrame(timeMs);
  };

  const dispose = (): void => {
    if (cleanupInProgress) return;

    cleanupStarted = true;
    running = false;
    cleanupInProgress = true;

    try {
      cancelFrameRegistration(frameRegistration);
    } finally {
      cleanupInProgress = false;
    }
  };

  if (options.autoplay) play();

  return {
    play,
    pause,
    seek,
    dispose,
    get time() {
      return currentTime;
    },
    get running() {
      return running && !cleanupStarted;
    },
  };
};

/** 读取系统 `prefers-reduced-motion: reduce` 偏好；无 `matchMedia` 环境（如 SSR）返回 `false` */
export const prefersReducedMotion = (): boolean => environment().matchMedia?.(REDUCED_MOTION_QUERY)?.matches ?? false;

/** 订阅系统动效偏好变化，返回解除订阅的函数 */
export const subscribeReducedMotion = (notify: () => void): (() => void) => {
  const media = environment().matchMedia?.(REDUCED_MOTION_QUERY);
  media?.addEventListener?.('change', notify);
  return () => media?.removeEventListener?.('change', notify);
};

/**
 * 把作者动画开关与系统减少动态效果偏好解析为最终播放状态
 * @description 未显式配置时跟随系统偏好；显式 `true` / `false` 始终覆盖系统偏好
 */
export const resolveAnimationEnabled = (explicit: boolean | undefined, reducedMotion: boolean): boolean =>
  explicit ?? !reducedMotion;

/** 判断场景及箭头、Pattern 内容是否包含动画 */
export const sceneHasAnimations = (scene: Scene): boolean => collectTracks(scene).length > 0;

/** 检查完整内容闭包中的自动播放轨道 */
export const sceneHasAutoplayTrigger = (scene: Scene): boolean => collectTracks(scene).some(isAutoplayTrigger);

/**
 * 计算场景全部动画的总时长（毫秒）
 * @param scene 待统计的场景对象
 * @returns 总时长（毫秒）；若无动画返回 `0`，若任一轨道无限循环返回 `null`
 */
export const sceneAnimationDurationMs = (scene: Scene): number | null => {
  const tracks = collectTracks(scene);
  if (tracks.length === 0) return 0;

  let max = 0;

  for (const track of tracks) {
    const end = trackEndMs(track);
    if (!Number.isFinite(end)) return null;
    if (end > max) max = end;
  }

  return max;
};

/** 绑定 root 自身及 descendants 上的全部 WAAPI descriptors */
export const bindWaapiDescriptors = (root: Element): AnimationControls =>
  bindWaapiDescriptorElements(
    [...(root.matches('[data-retikz-anim]') ? [root] : []), ...root.querySelectorAll('[data-retikz-anim]')],
    () => true,
  );
