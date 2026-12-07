import type { Lang } from '@/i18n';

/** Node 拓扑依赖关系 Block 图的双语文本 */
export const nodeTopologyBlockI18n: Record<
  Lang,
  {
    upName: string;
    upDesc: string;
    upRefsLabel: string;
    upRefsVal: string;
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
    downPathLabel: string;
    downPathVal: string;
    downRelLabel: string;
    downRelVal: string;
    downScopeLabel: string;
    downScopeVal: string;
  }
> = {
  zh: {
    upName: '上游依赖（生产者）',
    upDesc: 'Node 编译读取的外部通道',
    upRefsLabel: '目标 Node / Coordinate / Scope',
    upRefsVal: '相对定位读取中心、锚点或边界',
    upScopeLabel: '祖先 Scope 继承环境',
    upScopeVal: 'defaults.node · theme.mode · scopeChain · proposal',
    selfName: 'Node 条目',
    selfDesc: '消费定位与样式，发布几何与包围盒',
    selfReadLabel: '读取记录（prepare）',
    selfReadVal: 'referenceReads · dependencies',
    selfPubLabel: '对外产出',
    selfPubVal: '名称几何绑定 · 局部布局包围盒 · 图元',
    downName: '下游消费者',
    downDesc: '订阅 Node 几何或包围盒的条目',
    downPathLabel: 'Path 连线',
    downPathVal: '读取节点中心、锚点或边界交点',
    downRelLabel: '后续相对定位元素',
    downRelVal: 'Node / Coordinate / Scope 引用本节点名称',
    downScopeLabel: '直接父 Scope',
    downScopeVal: '收集节点布局包围盒计算包络',
  },
  en: {
    upName: 'Upstream Producers',
    upDesc: 'External channels read by Node',
    upRefsLabel: 'Target Node / Coordinate / Scope',
    upRefsVal: 'Relative position reads center, anchor, or boundary',
    upScopeLabel: 'Ancestor Scope Context',
    upScopeVal: 'defaults.node · theme.mode · scopeChain · proposal',
    selfName: 'Node Entry',
    selfDesc: 'Consumes placement/style, publishes geometry',
    selfReadLabel: 'Observed reads (prepare)',
    selfReadVal: 'referenceReads · dependencies',
    selfPubLabel: 'Published outputs',
    selfPubVal: 'Named geometry · local layout bounds · primitives',
    downName: 'Downstream Consumers',
    downDesc: 'Entries reading Node geometry or bounds',
    downPathLabel: 'Path connectors',
    downPathVal: 'Read center, anchor, or boundary intersections',
    downRelLabel: 'Later relative entries',
    downRelVal: 'Node / Coordinate / Scope referencing this name',
    downScopeLabel: 'Enclosing Scope',
    downScopeVal: 'Collects local bounds for envelope calculation',
  },
};
