import type {
  CanonicalScope,
  LayoutProposal,
  LayoutChildResult,
  Transform,
  IRChild,
  CompileOccurrenceLocator,
  CompileWarning,
  CompiledCoordinate,
  CompiledNode,
  CompiledScope,
  CompiledPath,
  IRCoordinate,
  IRNode,
  IRScope,
  ScenePrimitive,
} from '@retikz/core';
import type { PropertyPath } from '@retikz/foundation';

import type { CompileOwnerKey } from '../../provenance';
import type { CompositeReplayTransaction, CompileRuntime } from '../../runtime';
import type { PendingPathEmission } from '../leaf';
import type { ScopeExecutionSteps } from '../scope';
import type { SubtreeCompileContext, SubtreeCompileRuntime } from '../subtree';

/** 延迟路径的图元占位标识 */
export const PATH_PLACEHOLDER = 'path-placeholder';

/** 编译期图元数组的元素：Scene primitive 或路径占位项 */
export type InternalScenePrimitive = ScenePrimitive | { type: typeof PATH_PLACEHOLDER };

/** zIndex 只作为编译期旁路信息，不写入 Scene primitive */
type PrimitiveZIndexMap = WeakMap<ScenePrimitive, number>;

/** 无名称读写、诊断、运行时输入或嵌套组件的试算贡献；不含回调句柄或可变工作区 */
export type RetainedProbeOutput = {
  child: IRChild;
  proposal: LayoutProposal;
  chain: ReadonlyArray<Transform>;
  targetChain: ReadonlyArray<Transform>;
  /** 重放时只需重新放置已有局部产物 */
  localPlacement: boolean;
  layout: Omit<LayoutChildResult, 'replay'>;
  contribution: Omit<CompositeReplayTransaction, 'owner' | 'originOccurrence' | 'used' | 'materialize'>;
};

/** 增量驱动按生成位置选择基础阶段；遍历器仍负责发布、命名与排序 */
export type CompositeElementDispatcher = {
  // 嵌套作者只发布不可写的 id 集合，不共享声明基线
  publishNestedIds?: (occurrence: CompileOccurrenceLocator, ids: ReadonlyMap<string, number>) => void;
  /** 将本轮位置关联到同父稳定身份；公开来源始终使用原位置 */
  identify: (occurrence: CompileOccurrenceLocator, key: string | null) => void;
  /** 在已闭合的局部坐标系中复用绘制与名称发布，未命中时按原顺序求值 */
  block?: (
    runtime: CompileRuntime,
    output: TreeOutputState,
    frame: SubtreeCompileRuntime,
    occurrence: CompileOccurrenceLocator,
    input: ReadonlyArray<unknown>,
    layouts: ReadonlyArray<object>,
    compile: (frame: SubtreeCompileRuntime) => void,
    page?: object,
    range?: boolean,
  ) => boolean;
  /** 在变换后的环境重新物化试算结果，不覆盖原始试算阶段 */
  probe: (
    occurrence: CompileOccurrenceLocator,
    replay: boolean,
  ) => {
    current?: RetainedProbeOutput;
    begin: () => CompositeElementDispatcher;
    store: (output: RetainedProbeOutput) => void;
  };
  node: (
    runtime: CompileRuntime,
    occurrence: CompileOccurrenceLocator,
    ir: IRNode,
    path: PropertyPath,
    frame: SubtreeCompileContext,
  ) => CompiledNode;
  coordinate: (
    runtime: CompileRuntime,
    occurrence: CompileOccurrenceLocator,
    ir: IRCoordinate,
    frame: SubtreeCompileContext,
  ) => CompiledCoordinate;
  path: (runtime: CompileRuntime, pending: PendingPathEmission) => CompiledPath;
  resolveScope: (
    runtime: CompileRuntime,
    occurrence: CompileOccurrenceLocator,
    ir: IRScope,
    path: PropertyPath,
    frame: SubtreeCompileContext,
    themePath: string,
  ) => CanonicalScope;
  compileScope: (
    runtime: CompileRuntime,
    occurrence: CompileOccurrenceLocator,
    ir: IRScope,
    frame: SubtreeCompileContext,
    steps: ScopeExecutionSteps,
    diagnostics: ReadonlyArray<CompileWarning>,
  ) => CompiledScope;
};

/** 当前子树输出的排序记录与尚未回填的路径数 */
export type TreeOutputState = {
  /** 本次执行的图元排序旁路表 */
  zIndexMap: PrimitiveZIndexMap;
  /** 本次执行尚未回填的占位数量 */
  pendingPathCount: number;
  /** 仅增量作者实例及其试算子树携带 */
  compositeDispatcher?: CompositeElementDispatcher;
};

/** 单个子树执行器的运行环境与输出状态配对 */
export type TreeExecutionHost = {
  /** 当前编译运行环境 */
  runtime: CompileRuntime;
  /** 当前子树输出的排序与延迟路径计数 */
  output: TreeOutputState;
};

/** 单个子元素在当前层的索引、出现位置与来源归属 */
export type ChildCompileSite = {
  /** 当前层中的声明或输出下标 */
  index: number;
  /** 编译期出现位置 */
  occurrence: CompileOccurrenceLocator;
  /** 语义归属标识（开启来源追踪时提供） */
  semanticOwner?: CompileOwnerKey;
};

/** 已准备出现位置、展开深度与生成标记的子元素编译位点 */
export type PreparedChildSite = ChildCompileSite & {
  /** 当前组件展开深度 */
  compositeDepth: number;
  /** 是否来自组件输出生成 */
  generated: boolean;
};
