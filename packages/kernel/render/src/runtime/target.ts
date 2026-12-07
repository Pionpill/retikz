import type { Scene } from '@retikz/core';
import type { PerformanceTraceSink } from '@retikz/foundation';
import type { ReconcilerCommitTarget } from '@retikz/reconciler';

import type { AnimationControls } from '../animation';
import { isRetikzRenderError, RetikzRenderError, RetikzRenderErrorCode } from '../error';
import { createBuiltinCanvasRenderer } from './canvas';
import { prepareRuntimeConfig } from './config';
import type { InputRenderRuntimeConfig } from './config';
import { getRendererExecutor, isRenderer, isSvgHost, isCanvasHost } from './renderer';
import type { Renderer, RendererFactory, RendererRead, InputRendererFactory } from './renderer';
import { runtimeStructuralEquals } from './shared';
import { createBuiltinSvgRenderer } from './svg';

/** 根据宿主后端创建对应的内置渲染器 */
export const createBuiltinRenderer = ((input: InputRendererFactory) =>
  input.backend === 'svg'
    ? createBuiltinSvgRenderer(input.host, input.immutableOptions)
    : createBuiltinCanvasRenderer(input.host, input.immutableOptions)) as RendererFactory;

/** 同一宿主重建编译会话时交接 renderer 的句柄 */
export type RenderLease = Readonly<{ renderer: Renderer }>;
const leaseOwners = new WeakMap<RenderLease, object>();
/** 编译结果到保留式宿主的接线配置 */
export type RenderTargetOptions = Readonly<{
  /** 宿主提交的可选观测出口 */
  trace?: PerformanceTraceSink;
  /** 创建当前宿主的后端实例 */
  rendererFactory: RendererFactory;
  /** 重建会话时可接管的现有后端 */
  rendererLease?: RenderLease;
  /** 每次准备读取本次输出配置 */
  configuration: () => InputRenderRuntimeConfig;
  /** 首次建立新宿主或接管已有宿主 */
  mountMode?: 'create' | 'adopt';
}> &
  (
    | (Extract<InputRendererFactory, { backend: 'svg' }> &
        Readonly<{
          /** 接管 SVG 宿主时预期的首帧 */
          expectedInitialScene?: Scene;
        }>)
    | Extract<InputRendererFactory, { backend: 'canvas' }>
  );
/** Render 对外的读取及单目标提交能力 */
export type RenderTarget = Readonly<{
  /** 供会话调度的单目标提交协议 */
  target: ReconcilerCommitTarget;
  /** 仅返回最近成功提交的宿主状态 */
  read: () => RendererRead;
  /** 会话之间交接后端所有权的稳定句柄 */
  lease: RenderLease;
}>;

/** 验证 renderer 的宿主归属，不允许把别的宿主接入本目标 */
const isRetikzRendererForHost = (renderer: Renderer, options: RenderTargetOptions): boolean =>
  isRenderer(renderer) && renderer.backend === options.backend && renderer.host === options.host;

const invalidRendererRead = (cause: unknown): never => {
  throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeRendererInvalid, cause });
};

const findPropertyDescriptor = (value: object, key: PropertyKey): PropertyDescriptor | undefined => {
  let current: object | null = value;

  while (current !== null) {
    const descriptor = Object.getOwnPropertyDescriptor(current, key);
    if (descriptor !== undefined) return descriptor;
    current = Object.getPrototypeOf(current);
  }

  return undefined;
};

const captureAnimationState = <TValue extends number | boolean>(
  controls: object,
  key: 'time' | 'running',
  validate: (value: unknown) => value is TValue,
): (() => TValue) => {
  const descriptor = findPropertyDescriptor(controls, key);
  if (descriptor === undefined) return invalidRendererRead({ controls, key });

  const read =
    descriptor.get === undefined ? () => descriptor.value as unknown : () => descriptor.get?.call(controls) as unknown;
  const initial = read();
  if (!validate(initial)) return invalidRendererRead({ controls, key, value: initial });

  return () => {
    try {
      const value = read();
      return validate(value) ? value : invalidRendererRead({ controls, key, value });
    } catch (cause) {
      if (isRetikzRenderError(cause)) throw cause;
      return invalidRendererRead(cause);
    }
  };
};

const freezeAnimationControls = (
  controls: AnimationControls,
  cache: WeakMap<object, AnimationControls>,
): AnimationControls => {
  const candidate: unknown = controls;
  if (typeof candidate !== 'object' || candidate === null) return invalidRendererRead(controls);

  const cached = cache.get(candidate);
  if (cached !== undefined) return cached;

  const play = Reflect.get(candidate, 'play');
  const pause = Reflect.get(candidate, 'pause');
  const seek = Reflect.get(candidate, 'seek');
  const dispose = Reflect.get(candidate, 'dispose');
  if (
    typeof play !== 'function' ||
    typeof pause !== 'function' ||
    typeof seek !== 'function' ||
    typeof dispose !== 'function'
  ) {
    return invalidRendererRead(controls);
  }

  const readTime = captureAnimationState<number>(
    candidate,
    'time',
    (value): value is number => typeof value === 'number' && Number.isFinite(value),
  );
  const readRunning = captureAnimationState<boolean>(
    candidate,
    'running',
    (value): value is boolean => typeof value === 'boolean',
  );

  const wrapper: AnimationControls = {
    play: () => {
      Reflect.apply(play, candidate, []);
    },
    pause: () => {
      Reflect.apply(pause, candidate, []);
    },
    seek: (timeMs: number) => {
      Reflect.apply(seek, candidate, [timeMs]);
    },
    dispose: () => {
      Reflect.apply(dispose, candidate, []);
    },
    get time() {
      return readTime();
    },
    get running() {
      return readRunning();
    },
  };

  const frozen = Object.freeze(wrapper);
  cache.set(candidate, frozen);

  return frozen;
};

const snapshotRendererRead = (read: RendererRead, cache: WeakMap<object, AnimationControls>): RendererRead => {
  try {
    return Object.freeze({
      snapshot: read.snapshot,
      ...(read.animation === undefined ? {} : { animation: freezeAnimationControls(read.animation, cache) }),
    });
  } catch (cause) {
    if (isRetikzRenderError(cause)) throw cause;
    throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeRendererInvalid, cause });
  }
};

/** 创建与计算会话解耦的宿主提交目标 */
export const createRenderTarget = (input: RenderTargetOptions): RenderTarget => {
  let options: RenderTargetOptions;
  try {
    if (input.backend === 'svg') options = { ...input };
    else options = { ...input };
  } catch (cause) {
    throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeParticipantInputInvalid, cause });
  }
  if (!(options.backend === 'svg' ? isSvgHost(options.host) : isCanvasHost(options.host)))
    throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeParticipantInputInvalid, cause: options });
  const owner = {};
  const renderer =
    options.rendererLease?.renderer ??
    (options.backend === 'svg'
      ? options.rendererFactory({ backend: 'svg', host: options.host, immutableOptions: options.immutableOptions })
      : options.rendererFactory({ backend: 'canvas', host: options.host, immutableOptions: options.immutableOptions }));
  if (!isRetikzRendererForHost(renderer, options)) {
    let disposeFailure: unknown;
    if (options.rendererLease === undefined) {
      try {
        getRendererExecutor(renderer)?.dispose();
      } catch (cause) {
        disposeFailure = cause;
      }
    }
    throw new RetikzRenderError({
      code: RetikzRenderErrorCode.RuntimeRendererInvalid,
      cause: { renderer, disposeFailure },
    });
  }
  const executor = getRendererExecutor(renderer);
  if (executor === undefined) throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeRendererInvalid });
  const lease = options.rendererLease ?? Object.freeze({ renderer });
  if (options.rendererLease === undefined) leaseOwners.set(lease, owner);
  let committedRead: RendererRead | undefined;
  let disposed = false;
  const leaseRevision = options.rendererLease === undefined ? undefined : executor.read().snapshot.revision;
  const offset = leaseRevision === undefined ? 0 : leaseRevision + 1;
  const animationControlsCache = new WeakMap<object, AnimationControls>();
  const target: ReconcilerCommitTarget = {
    prepare: message => {
      try {
        const mounted = committedRead !== undefined || leaseRevision !== undefined;
        const priorRead = committedRead;
        const priorOwner = leaseOwners.get(lease);
        if (disposed || (committedRead && priorOwner !== owner)) {
          throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeScenePatchRevisionMismatch });
        }
        const first = committedRead === undefined;
        const revision = message.revision + offset;
        const incoming =
          offset === 0
            ? message
            : message.kind === 'snapshot'
              ? { ...message, revision }
              : { ...message, baseRevision: message.baseRevision + offset, revision };
        if (
          first &&
          options.backend === 'svg' &&
          options.expectedInitialScene !== undefined &&
          (incoming.kind !== 'snapshot' || !runtimeStructuralEquals(options.expectedInitialScene, incoming.scene))
        ) {
          throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeRendererInitialFrameMismatch });
        }
        const sameCompilation =
          incoming.kind === 'patch' && incoming.patches.length === 0 && incoming.root === undefined;
        const token = executor.prepare(
          incoming,
          prepareRuntimeConfig(options.configuration()),
          !mounted ? (options.mountMode ?? 'create') : undefined,
        );
        let committed = false;
        return {
          commit: () => {
            token.commit();
            committedRead = snapshotRendererRead(executor.read(), animationControlsCache);
            leaseOwners.set(lease, owner);
            committed = true;
          },
          rollback: () => {
            committed = false;
            token.rollback();
            committedRead = priorRead;
            if (priorOwner === undefined) leaseOwners.delete(lease);
            else leaseOwners.set(lease, priorOwner);
          },
          dispose: () => {
            try {
              token.dispose();
            } finally {
              if (committed) {
                try {
                  options.trace?.({
                    owner: `kernel/render/${options.backend}`,
                    phase: mounted ? 'update' : 'commit',
                    unit: 'scene-change',
                    outcome: incoming.kind === 'patch' ? 'incremental' : 'full',
                    visited: sameCompilation ? 0 : 1,
                    reused: 0,
                    changed: sameCompilation ? 0 : 1,
                  });
                } catch {
                  /* 观测失败不撤销宿主提交 */
                }
              }
            }
          },
        };
      } catch (cause) {
        if (isRetikzRenderError(cause)) throw cause;
        throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeRendererPrepareFailed, cause });
      }
    },
    dispose: () => {
      disposed = true;
      committedRead = undefined;
      if (
        leaseOwners.get(lease) === owner ||
        (leaseOwners.get(lease) === undefined && options.rendererLease === undefined)
      ) {
        executor.dispose();
        leaseOwners.delete(lease);
      }
    },
  };
  return {
    target,
    lease,
    read: () => {
      if (disposed || committedRead === undefined)
        throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeScenePatchSnapshotMismatch });
      return committedRead;
    },
  };
};
