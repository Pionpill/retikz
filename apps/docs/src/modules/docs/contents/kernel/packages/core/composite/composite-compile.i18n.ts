import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** Composite 双向编译协议 Block 流程图的多语言文本 */
export const compositeCompileI18n: Record<
  Lang,
  {
    resDesc: string;
    ctxDesc: string;
    ccDesc: string;
    ccBody: ReadonlyArray<FunctionBodyItem<never>>;
    outDesc: string;
    measureDesc: string;
    measureBody: ReadonlyArray<FunctionBodyItem<never>>;
    layoutDesc: string;
    layoutBody: ReadonlyArray<FunctionBodyItem<never>>;
    replayDesc: string;
    replayBody: ReadonlyArray<FunctionBodyItem<never>>;
  }
> = {
  zh: {
    resDesc: '经 Schema 校验后的只读领域输入',
    ctxDesc: '提案、求值模式、隔离试算与运行时绑定',
    ccDesc: '在隔离工作区内按求值模式生成产出',
    ccBody: [
      { label: 'evaluation.kind === contribution', value: '仅算轴向尺寸贡献，省去整棵子树展开' },
      { id: 'cc-measure', label: 'context.measureChild', value: '按提案探查子项单轴自然/最小尺寸' },
      { id: 'cc-layout', label: 'context.layoutChild', value: '隔离试算完整子布局，失败可 raise 上抛' },
      { id: 'cc-replay', label: 'context.replay / patches', value: '单次重放选中结果，或返回局部补丁与 memo' },
    ],
    outDesc: '尺寸贡献、全量 children 或局部 patches',
    measureDesc: '轻量单轴尺寸探查',
    measureBody: [
      { label: '轴向求值', value: '优先走 contribution，不展开子树' },
      { label: '返回结果', value: 'resolved | failed，无重放令牌' },
    ],
    layoutDesc: '完整隔离试算与令牌签发',
    layoutBody: [
      { label: '隔离工作区', value: 'fork 命名空间与资源，零副作用' },
      { label: '试算产出', value: 'bounds · guides 与可查点 result' },
    ],
    replayDesc: '单次消费令牌并落地提交',
    replayBody: [
      { label: '单次包装', value: '附加数值 transforms / clip，免重编' },
      { label: '名称提交', value: '试算 id 重投影后写入外层栈' },
    ],
  },
  en: {
    resDesc: 'Schema-validated read-only payload',
    ctxDesc: 'Proposal, evaluation, probes & bindings',
    ccDesc: 'Produce output per evaluation mode',
    ccBody: [
      { label: 'evaluation.kind === contribution', value: 'Return axis size; skip full subtree' },
      { id: 'cc-measure', label: 'context.measureChild', value: 'Probe child size on one axis' },
      { id: 'cc-layout', label: 'context.layoutChild', value: 'Isolated child layout; raise on fail' },
      { id: 'cc-replay', label: 'context.replay / patches', value: 'Single-use replay or local patches' },
    ],
    outDesc: 'Axis contribution, children, or patches',
    measureDesc: 'Lightweight single-axis probe',
    measureBody: [
      { label: 'Axis query', value: 'Uses contribution; skips subtree' },
      { label: 'Result', value: 'resolved | failed; no replay token' },
    ],
    layoutDesc: 'Isolated trial layout & token',
    layoutBody: [
      { label: 'Isolated fork', value: 'Forks namespaces & resources' },
      { label: 'Probe output', value: 'bounds, guides & result token' },
    ],
    replayDesc: 'Single-use commit & projection',
    replayBody: [
      { label: 'Numeric wrap', value: 'Add transforms/clip; no recompile' },
      { label: 'ID commit', value: 'Reproject probed IDs to outer stack' },
    ],
  },
};
