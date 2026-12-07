import type { Lang } from '@/i18n';

/** Scope 拓扑依赖关系 Block 图的双语文本 */
export const scopeTopologyBlockI18n: Record<
  Lang,
  {
    upName: string;
    upDesc: string;
    upParentLabel: string;
    upParentVal: string;
    upChildrenLabel: string;
    upChildrenVal: string;
    upRefsLabel: string;
    upRefsVal: string;
    selfName: string;
    selfDesc: string;
    selfEnterLabel: string;
    selfEnterVal: string;
    selfExitLabel: string;
    selfExitVal: string;
    downName: string;
    downDesc: string;
    downDescLabel: string;
    downDescVal: string;
    downExtLabel: string;
    downExtVal: string;
    downParentLabel: string;
    downParentVal: string;
  }
> = {
  zh: {
    upName: '上游依赖（生产者）',
    upDesc: 'Scope 进入前与返回后读取的输入',
    upParentLabel: '父 Scope / Root 环境',
    upParentVal: 'inheritedStyle · scopeChain',
    upChildrenLabel: '直接非路径子项布局',
    upChildrenVal: 'Node / 子 Scope / Composite 的局部 layouts',
    upRefsLabel: '定位与裁剪引用',
    upRefsVal: '相对放置或预解析 clip 路径触发的 referenceReads',
    selfName: 'Scope 条目',
    selfDesc: '双向承接继承下发与包络发布',
    selfEnterLabel: '进入前（resolve）',
    selfEnterVal: '合并 CanonicalScope 继承配置与变换链',
    selfExitLabel: '返回后（compile）',
    selfExitVal: 'envelopeBounds · emit.clip · publishedChildren',
    downName: '下游消费者',
    downDesc: '消费 Scope 继承、包络与输出的条目',
    downDescLabel: '后代条目',
    downDescVal: '继承 defaults、theme 与组合后的 scopeChain',
    downExtLabel: '外部 Path / 相对定位元素',
    downExtVal: '按名称读取 Scope 对外发布的包络几何',
    downParentLabel: '直接父容器',
    downParentVal: '复用 publishedChildren 与局部聚合贡献',
  },
  en: {
    upName: 'Upstream Producers',
    upDesc: 'Inputs read before & after child traversal',
    upParentLabel: 'Parent Scope / Root',
    upParentVal: 'inheritedStyle · scopeChain',
    upChildrenLabel: 'Direct non-path child layouts',
    upChildrenVal: 'Local layouts of Nodes, child Scopes, Composites',
    upRefsLabel: 'Placement & clip reads',
    upRefsVal: 'referenceReads from relative placement or clip path',
    selfName: 'Scope Entry',
    selfDesc: 'Bridges downward inheritance & upward envelope',
    selfEnterLabel: 'Pre-child (resolve)',
    selfEnterVal: 'Merged CanonicalScope inheritance & transforms',
    selfExitLabel: 'Post-child (compile)',
    selfExitVal: 'envelopeBounds · emit.clip · publishedChildren',
    downName: 'Downstream Consumers',
    downDesc: 'Entries consuming inheritance, envelope & output',
    downDescLabel: 'Descendant entries',
    downDescVal: 'Inherit defaults, theme & composed scopeChain',
    downExtLabel: 'External Paths / relative entries',
    downExtVal: 'Read published Scope envelope geometry by name',
    downParentLabel: 'Enclosing parent',
    downParentVal: 'Reuses publishedChildren & assembled contribution',
  },
};
