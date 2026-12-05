import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** Path 编译与宿主协议 Block 流程图的多语言文本 */
export const pathCompileI18n: Record<
  Lang,
  {
    resDesc: string;
    ctxDesc: string;
    prepDesc: string;
    cpDesc: string;
    cpBody: ReadonlyArray<FunctionBodyItem<never>>;
    bindDesc: string;
    bindBody: ReadonlyArray<FunctionBodyItem<never>>;
    hostDesc: string;
    hostBody: ReadonlyArray<FunctionBodyItem<never>>;
    outDesc: string;
  }
> = {
  zh: {
    resDesc: '已绑定 PathDefinition 的规范路径',
    ctxDesc: '目标求值、文本测量与资源登记能力',
    prepDesc: '调用方注入的可复用分片',
    cpDesc: '目标绑定、宿主隔离与切片跳过',
    cpBody: [
      '若 prepared.emit 已提供则直接返回',
      { id: 'pc-bind', label: 'bindPathTargets', value: '复用或按 PropertyPath 绑定步骤目标' },
      { id: 'pc-host', label: 'emitDefinedPath', value: '构造宿主视图执行定义并校验快照' },
    ],
    bindDesc: '按属性路径索引目标，命中时还原步骤',
    bindBody: [
      { label: 'restorePathStepTargets', value: '命中 prepared.targets 还原步骤引用' },
      { label: 'bindPathStepTargets', value: '按游标求值七类目标并写入 Map' },
    ],
    hostDesc: '派生受控上下文并核验图元与资源',
    hostBody: [
      { label: 'createPathDefinitionContext', value: '注入 materialize / emitStroke / wrapOutput' },
      { label: 'definition.compile', value: '调用内置或自定义路径定义' },
      { label: 'snapshotPathCompileResult', value: '校验资源白名单、禁 resources 并快照' },
    ],
    outDesc: '目标绑定、快照图元与描边分片',
  },
  en: {
    resDesc: 'Bound PathDefinition & canon',
    ctxDesc: 'Target, text & paint context',
    prepDesc: 'Caller-supplied slices',
    cpDesc: 'Bind, isolate host & skip slices',
    cpBody: [
      'Return cached output if prepared.emit exists',
      { id: 'pc-bind', label: 'bindPathTargets', value: 'Reuse or bind targets by path' },
      { id: 'pc-host', label: 'emitDefinedPath', value: 'Run definition & snapshot output' },
    ],
    bindDesc: 'Index targets by path; restore steps on hit',
    bindBody: [
      { label: 'restorePathStepTargets', value: 'Restore step targets on prepared hit' },
      { label: 'bindPathStepTargets', value: 'Evaluate 7 target forms into Map' },
    ],
    hostDesc: 'Derive controlled view & guard output',
    hostBody: [
      { label: 'createPathDefinitionContext', value: 'Expose materialize / emitStroke' },
      { label: 'definition.compile', value: 'Run builtin or custom kind' },
      { label: 'snapshotPathCompileResult', value: 'Allowlist, no resources & copy' },
    ],
    outDesc: 'Targets, snapshots & slices',
  },
};
