import type { Lang } from '@/i18n';

/** Path 拓扑依赖关系 Block 图的双语文本 */
export const pathTopologyBlockI18n: Record<
  Lang,
  {
    upName: string;
    upDesc: string;
    upTargetsLabel: string;
    upTargetsVal: string;
    upScopeLabel: string;
    upScopeVal: string;
    selfName: string;
    selfDesc: string;
    selfReadLabel: string;
    selfReadVal: string;
    selfPubLabel: string;
    selfPubVal: string;
    downName: string;
    downDesc: string;
    downScopeLabel: string;
    downScopeVal: string;
    downSceneLabel: string;
    downSceneVal: string;
  }
> = {
  zh: {
    upName: '上游依赖（生产者）',
    upDesc: 'Path 在 output 阶段读取的通道',
    upTargetsLabel: 'Node / Coordinate / Scope',
    upTargetsVal: '读取端点与步骤目标的中心、锚点或边界',
    upScopeLabel: '祖先 Scope 继承环境',
    upScopeVal: 'defaults.path · theme.mode · scopeChain',
    selfName: 'Path 条目',
    selfDesc: '延迟求值纯消费端，不发布名称',
    selfReadLabel: '读取记录（output）',
    selfReadVal: 'referenceReads · targets 绑定',
    selfPubLabel: '对外产出',
    selfPubVal: '描边/箭头/标签图元与包围盒（无名称发布）',
    downName: '下游消费者',
    downDesc: '汇总路径图元与包围盒的容器',
    downScopeLabel: '直接父 Scope',
    downScopeVal: '应用裁剪（clip）并组装局部输出',
    downSceneLabel: '根场景输出',
    downSceneVal: '合并图元排序与整图包围盒',
  },
  en: {
    upName: 'Upstream Producers',
    upDesc: 'Channels read by Path in output phase',
    upTargetsLabel: 'Node / Coordinate / Scope',
    upTargetsVal: 'Read center, anchor, or boundary of step targets',
    upScopeLabel: 'Ancestor Scope Context',
    upScopeVal: 'defaults.path · theme.mode · scopeChain',
    selfName: 'Path Entry',
    selfDesc: 'Deferred consumer, publishes no names',
    selfReadLabel: 'Observed reads (output)',
    selfReadVal: 'referenceReads · target bindings',
    selfPubLabel: 'Published outputs',
    selfPubVal: 'Stroke/arrow/label primitives & bounds (no names)',
    downName: 'Downstream Consumers',
    downDesc: 'Containers assembling path output',
    downScopeLabel: 'Enclosing Scope',
    downScopeVal: 'Applies clipping & assembles local output',
    downSceneLabel: 'Root Scene Output',
    downSceneVal: 'Merges sorted primitives & scene bounds',
  },
};
