import type {
  CompileExpansionKind,
  Transform,
  CompileOccurrenceLocator,
  CompositeReplay,
  IRChild,
  IRScope,
  SceneClipPath,
  CompositeArtifact,
} from '@retikz/core';

import type { CompileOwnerKey } from '../../provenance';
import type {
  CompileRuntime,
  CompositeCompileOwner,
  CompositeReplayTransaction,
  CompositeRuntimeOutputChild,
} from '../../runtime';
import type { PreparedChildSite, TreeOutputState } from '../_shared';
import type { ScopeExecutionOptions } from '../scope';
import type { SubtreeCompileRuntime, SubtreeOutputContribution, SubtreeCompileHost } from '../subtree';
import type { CompositeOutputList } from './output-list';

/** 完成预检的重放事务及外层裁剪 */
export type PreparedReplay = {
  /** 选中的隔离试编译贡献 */
  transaction: CompositeReplayTransaction;
  /** 预检阶段解析的包装裁剪 */
  wrapperClipPath?: SceneClipPath;
};

/** 完成归属检查的组件输出子项 */
export type PreparedRuntimeOutput = {
  /** 绑定输入、重放或生成 Scope */
  output: CompositeRuntimeOutputChild;
  /** 生成 Scope 预先解析的裁剪 */
  scopeClipPath?: SceneClipPath;
};

/** 预检成功后供输出提交使用的句柄索引 */
export type PreparedCompositeOutputs = {
  /** 输出句柄对应的完整子项 */
  outputs: ReadonlyMap<object, PreparedRuntimeOutput>;
  /** 重放凭证对应的事务 */
  replays: ReadonlyMap<CompositeReplay, PreparedReplay>;
};

/** Composite 执行所需的遍历操作，不持有遍历器的私有状态 */
export type CompositeCompileHost = SubtreeCompileHost & {
  output: TreeOutputState;
  /** 将普通生成 Scope 的子项遍历绑定到本轮声明页 */
  registerScopeChildren: (scope: IRScope, compile: NonNullable<ScopeExecutionOptions['compileNested']>) => void;
  /** 接受已选择的子树贡献，输出容器由宿主维护 */
  acceptContribution: (frame: SubtreeCompileRuntime, contribution: SubtreeOutputContribution) => void;
  /** 编译一个已绑定输入或生成的子项 */
  compilePreparedChild: (child: IRChild, frame: SubtreeCompileRuntime, site: PreparedChildSite) => void;
  /** 编译生成的 Scope，允许其内容使用已预检的输出句柄 */
  compileScopeChild: (
    child: IRScope,
    index: number,
    frame: SubtreeCompileRuntime,
    options?: ScopeExecutionOptions,
  ) => void;
};

/** 重放与输出提交的显式依赖 */
export type CompositeExecutionContext = {
  /** 大型已提交 Scope 延迟到实际执行该 Scope 时按页提交 */
  scopes?: WeakMap<
    CompositeRuntimeOutputChild,
    (frame: SubtreeCompileRuntime, owner?: CompileOwnerKey, transforms?: ReadonlyArray<Transform>) => void
  >;
  /** 当前编译的工作区与名称环境 */
  runtime: CompileRuntime;
  /** 递归与诊断调度能力 */
  host: CompositeCompileHost;
};

/** 单次组件输出展开内不变的执行、归属与预检索引 */
export type CompositeOutputContext = {
  /** 重放与输出提交的底层执行能力 */
  execution: CompositeExecutionContext;
  /** 所属组件回调身份 */
  owner: CompositeCompileOwner;
  /** 当前组件展开深度 */
  compositeDepth: number;
  /** 已通过预检的输出句柄与重放事务索引 */
  prepared: PreparedCompositeOutputs;
};

/** 单层组件输出提交的目标容器、展开位置与来源归属 */
export type CompositeOutputTarget = {
  /** 接收输出的子树帧 */
  frame: SubtreeCompileRuntime;
  /** 当前层的父出现位置 */
  parentOccurrence: CompileOccurrenceLocator;
  /** 当前层追加的展开段类型 */
  scopeSegment: typeof CompileExpansionKind.Output | typeof CompileExpansionKind.ScopeChild;
  /** 当前层归属语义 owner */
  semanticOwner?: CompileOwnerKey;
  /** 作者 Scope 前置变换，供重放名称投影使用 */
  authoredPreliminaryTransforms?: ReadonlyArray<Transform>;
};

/** 单个作者实例的一轮领域状态交换，不传递给生成的子项 */
export type CompositeMemoSlot = {
  /** 全部根页均已闭合，不含作者的显式布局覆盖 */
  closedChildren?: boolean;
  /** 作者回调完成后尝试共享已提交的子输出；artifact 单独更新 */
  reuseChildren?: (tree: CompositeOutputList, artifact?: CompositeArtifact) => boolean;
  checkOutputOwner?: (id: string) => void;
  memo?: object;
  declarations?: CompositeOutputList;
};
