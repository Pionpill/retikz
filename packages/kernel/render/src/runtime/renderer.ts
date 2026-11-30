import type { ValueOf } from '@retikz/foundation';
import type { ReconcilerPreparedCommit, SceneCommit } from '@retikz/reconciler';

import type { AnimationControls } from '../animation';
import { isRetikzRenderError, RetikzRenderError, RetikzRenderErrorCode } from '../error';
import type { InputRenderRuntimeConfig } from './config';
import type { SceneRuntimeSnapshot } from './scene-frame';
import { RenderSceneFrame } from './scene-frame';

/** renderer 增量能力等级 */
export const RendererCapability = {
  None: 'none',
  Group: 'group',
  Entity: 'entity',
} as const;

/** renderer 增量能力等级取值 */
export type RendererCapability = ValueOf<typeof RendererCapability>;

/** renderer 支持的宿主元素 */
export type RendererHost = SVGSVGElement | HTMLCanvasElement;

/** SVG renderer 的 session-lifetime immutable options */
export type SvgRendererImmutableOptions = Readonly<{
  /** 渲染后端种类 */
  backend: 'svg';
  /** 资源与 descriptor id 前缀 */
  idPrefix: string;
}>;

/** Canvas renderer 的 session-lifetime immutable options */
export type CanvasRendererImmutableOptions = Readonly<{
  /** 渲染后端种类 */
  backend: 'canvas';
  /** 资源与 descriptor id 前缀 */
  idPrefix: string;
  /** mount 时固定的设备像素比 */
  devicePixelRatio?: number;
}>;

/** renderer 的 session-lifetime immutable options */
export type RendererImmutableOptions = SvgRendererImmutableOptions | CanvasRendererImmutableOptions;

/** 后端提交回执；完整帧由 Render 持有，不要求第三方重放补丁以供读回 */
export type RendererReceipt = Readonly<{
  /** 最近成功应用到宿主的版本 */
  revision: number;
  /** 与该版本配套的动画控制器 */
  animation?: AnimationControls;
}>;

/** 宿主可读取的完整已提交帧 */
export type RendererRead = Readonly<{
  /** Render 持有的权威快照 */
  snapshot: SceneRuntimeSnapshot;
  /** 与同一 revision 对应的动画控制器 */
  animation?: AnimationControls;
}>;

/** renderer 私有 executor 公共作者契约 */
export type RendererDefinitionBase = Readonly<{
  /** renderer 支持的最大增量粒度 */
  capability: RendererCapability;
  /** 准备一次快照或局部更新；mode 仅用于首次接入宿主 */
  prepare: (
    message: SceneCommit,
    config: InputRenderRuntimeConfig,
    mode?: 'create' | 'adopt',
  ) => ReconcilerPreparedCommit;
  /** 读取已 commit 的 renderer state */
  read: () => RendererReceipt;
  /** 释放 renderer 与 host 资源 */
  dispose: () => void;
}>;

/** SVG renderer 作者输入 */
export type InputSvgRendererDefinition = RendererDefinitionBase &
  Readonly<{
    /** 标识 SVG 渲染后端 */
    backend: 'svg';
    /** 当前渲染器持有的 SVG 根元素 */
    host: SVGSVGElement;
  }>;

/** Canvas renderer 作者输入 */
export type InputCanvasRendererDefinition = RendererDefinitionBase &
  Readonly<{
    /** 标识 Canvas 渲染后端 */
    backend: 'canvas';
    /** 当前渲染器持有的 Canvas 根元素 */
    host: HTMLCanvasElement;
  }>;

/** renderer 作者输入 */
export type InputRendererDefinition = InputSvgRendererDefinition | InputCanvasRendererDefinition;

declare const rendererBrand: unique symbol;

/** renderer nominal token 的共享字段 */
export type RendererTokenBase = Readonly<{
  /** renderer 增量能力 */
  capability: RendererCapability;
  /** 用于区分名义类型的不透明标记 */
  [rendererBrand]: true;
}>;

/** 保留式 SVG 渲染器的名义类型令牌 */
export type SvgRenderer = RendererTokenBase &
  Readonly<{
    /** 标识 SVG 渲染后端 */
    backend: 'svg';
    /** 当前渲染器关联的稳定 SVG 根元素 */
    host: SVGSVGElement;
  }>;

/** 保留式 Canvas 渲染器的名义类型令牌 */
export type CanvasRenderer = RendererTokenBase &
  Readonly<{
    /** 标识 Canvas 渲染后端 */
    backend: 'canvas';
    /** 当前渲染器关联的稳定 Canvas 根元素 */
    host: HTMLCanvasElement;
  }>;

/** 保留式渲染器的名义类型令牌 */
export type Renderer = SvgRenderer | CanvasRenderer;

/** 渲染后端类型，由内置渲染器的 backend 判别字段派生 */
export type RenderMode = Renderer['backend'];

/** renderer factory 的判别输入 */
export type InputRendererFactory =
  | Readonly<{
      /** 选择与宿主元素匹配的渲染后端 */
      backend: 'svg';
      /** 工厂创建的渲染器所关联的根元素 */
      host: SVGSVGElement;
      /** 该挂载生命周期内固定的后端参数 */
      immutableOptions: SvgRendererImmutableOptions;
    }>
  | Readonly<{
      /** 选择与宿主元素匹配的渲染后端 */
      backend: 'canvas';
      /** 工厂创建的渲染器所关联的根元素 */
      host: HTMLCanvasElement;
      /** 该挂载生命周期内固定的后端参数 */
      immutableOptions: CanvasRendererImmutableOptions;
    }>;

/** Adapter 可注入的 renderer factory */
export type RendererFactory = {
  /** 创建 SVG renderer */
  (input: Extract<InputRendererFactory, Readonly<{ backend: 'svg' }>>): SvgRenderer;
  /** 创建 Canvas renderer */
  (input: Extract<InputRendererFactory, Readonly<{ backend: 'canvas' }>>): CanvasRenderer;
};

/** Render 私有 renderer executor */
type RendererExecutor = Pick<RendererDefinitionBase, 'dispose'> & {
  read: () => RendererRead;
  prepare: (...args: Parameters<RendererDefinitionBase['prepare']>) => ReconcilerPreparedCommit;
};

type PrepareFrame = (
  message: SceneCommit,
  snapshot: SceneRuntimeSnapshot,
  config: InputRenderRuntimeConfig,
  mode: 'create' | 'adopt' | undefined,
  frame: Pick<ReturnType<RenderSceneFrame['prepare']>, 'rootOf' | 'visitChanges'>,
) => ReconcilerPreparedCommit;

type RendererRegistration =
  | Omit<InputSvgRendererDefinition, 'prepare'>
  | Omit<InputCanvasRendererDefinition, 'prepare'>;

const rendererExecutors = new WeakMap<object, RendererExecutor>();

/** 判断动态宿主是否为 SVGSVGElement，兼容跨 realm 与无 DOM 构造器测试环境 */
export const isSvgHost = (value: unknown): value is SVGSVGElement => {
  if (typeof value !== 'object' || value === null) return false;

  const constructor = (globalThis as { SVGSVGElement?: typeof SVGSVGElement }).SVGSVGElement;
  if (constructor !== undefined) {
    if (value instanceof constructor) return true;
    const realmConstructor = Reflect.get(Reflect.get(value, 'ownerDocument') ?? {}, 'defaultView')?.SVGSVGElement;
    return typeof realmConstructor === 'function' && value instanceof realmConstructor;
  }

  return Reflect.get(value, 'tagName')?.toString().toLowerCase() === 'svg';
};

/** 判断动态宿主是否为 HTMLCanvasElement，兼容跨 realm 与无 DOM 构造器测试环境 */
export const isCanvasHost = (value: unknown): value is HTMLCanvasElement => {
  if (typeof value !== 'object' || value === null) return false;

  const constructor = (globalThis as { HTMLCanvasElement?: typeof HTMLCanvasElement }).HTMLCanvasElement;
  if (constructor !== undefined) {
    if (value instanceof constructor) return true;
    const realmConstructor = Reflect.get(Reflect.get(value, 'ownerDocument') ?? {}, 'defaultView')?.HTMLCanvasElement;
    return typeof realmConstructor === 'function' && value instanceof realmConstructor;
  }

  return Reflect.get(value, 'tagName')?.toString().toLowerCase() === 'canvas';
};

/** nominal renderer define helper 的判别重载 */
export type DefineRenderer = {
  /** 定义 SVG renderer */
  (input: InputSvgRendererDefinition): SvgRenderer;
  /** 定义 Canvas renderer */
  (input: InputCanvasRendererDefinition): CanvasRenderer;
};

const registerRenderer = (input: RendererRegistration, prepareFrame: PrepareFrame): Renderer => {
  const frame = new RenderSceneFrame();
  const { backend, host, capability, read, dispose } = input;
  const runtimeBackend: unknown = backend;
  const validHost = runtimeBackend === 'svg' ? isSvgHost(host) : runtimeBackend === 'canvas' && isCanvasHost(host);
  if (!validHost) {
    throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeRendererInvalid, cause: input });
  }

  const token = Object.freeze({
    backend,
    host,
    capability,
  }) as Renderer;
  let state: 'live' | 'disposing' | 'disposed' = 'live';

  const assertLive = (): void => {
    if (state !== 'live') throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeRendererDisposed });
  };

  rendererExecutors.set(
    token,
    Object.freeze({
      prepare: (message, config, mode) => {
        assertLive();
        const baseline = frame.snapshot;
        const candidate = frame.prepare(message);
        const hostCommit = prepareFrame(message, candidate.snapshot, config, mode, candidate);
        return {
          commit: () => {
            assertLive();
            if (frame.snapshot !== baseline)
              throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeScenePatchRevisionMismatch });
            hostCommit.commit();
            candidate.commit();
          },
          rollback: () => {
            candidate.rollback();
            hostCommit.rollback();
          },
          dispose: () => hostCommit.dispose(),
        };
      },
      read: () => {
        assertLive();
        try {
          const receipt = read();
          const snapshot = frame.snapshot;
          if (!snapshot || receipt.revision !== snapshot.revision)
            throw new RetikzRenderError({
              code: RetikzRenderErrorCode.RuntimeScenePatchSnapshotMismatch,
              cause: receipt,
            });
          return { snapshot, animation: receipt.animation };
        } catch (cause) {
          if (isRetikzRenderError(cause)) throw cause;
          throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeScenePatchSnapshotMismatch, cause });
        }
      },
      dispose: () => {
        if (state === 'disposed') return;

        state = 'disposing';
        dispose();
        frame.clear();
        state = 'disposed';
      },
    }),
  );

  return token;
};

const defineRendererImplementation = (input: InputRendererDefinition): Renderer => {
  try {
    return registerRenderer(input, (message, _snapshot, config, mode) => input.prepare(message, config, mode));
  } catch (cause) {
    if (isRetikzRenderError(cause)) throw cause;
    throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeRendererInvalid, cause });
  }
};

/** 定义 nominal renderer */
export const defineRenderer = defineRendererImplementation as DefineRenderer;

/** 判断动态值是否为当前 Render 实例创建的 renderer token */
export const isRenderer = (value: unknown): value is Renderer =>
  typeof value === 'object' && value !== null && rendererExecutors.has(value);

/** 读取 nominal renderer 的 Render 私有 executor */
export const getRendererExecutor = (renderer: Renderer): RendererExecutor | undefined =>
  rendererExecutors.get(renderer);

/** 内置后端直接借用已应用消息的帧，不再次解释或比对补丁 */
export const defineBuiltinRenderer = registerRenderer as {
  (input: Omit<InputSvgRendererDefinition, 'prepare'>, prepare: PrepareFrame): SvgRenderer;
  (input: Omit<InputCanvasRendererDefinition, 'prepare'>, prepare: PrepareFrame): CanvasRenderer;
};
