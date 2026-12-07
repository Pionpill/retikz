import type { Lang } from '@/i18n';

/** Scope 拓扑依赖关系 Block 图的双语文本 */
export const scopeTopologyBlockI18n: Record<
  Lang,
  {
    upElemName: string;
    upElemDesc: string;
    upElemLeafLabel: string;
    upElemLeafVal: string;
    upElemSubLabel: string;
    upElemSubVal: string;
    upElemRefLabel: string;
    upElemRefVal: string;
    upCtxName: string;
    upCtxDesc: string;
    upCtxScopeLabel: string;
    upCtxScopeVal: string;
    upCtxEnvLabel: string;
    upCtxEnvVal: string;
    selfName: string;
    selfDesc: string;
    selfDepsVal: string;
    selfReadsVal: string;
    selfCtxVal: string;
    selfConsVal: string;
    selfPubVal: string;
    downDescName: string;
    downDescDesc: string;
    downDescBody: string;
    downPathName: string;
    downPathDesc: string;
    downPathBody: string;
    downRelName: string;
    downRelDesc: string;
    downRelBody: string;
    downParentName: string;
    downParentDesc: string;
    downParentBody: string;
  }
> = {
  zh: {
    upElemName: '元素依赖',
    upElemDesc: '直接子项几何与外部引用目标',
    upElemLeafLabel: '直接子 Node / Coordinate',
    upElemLeafVal: '按 layout 通道贡献局部几何参与包络计算',
    upElemSubLabel: '子 Scope / Composite',
    upElemSubVal: '贡献子容器包络几何与聚合输出',
    upElemRefLabel: '外部命名目标',
    upElemRefVal: '相对放置或 clip 路径按名称读取参考几何',
    upCtxName: '上下文依赖',
    upCtxDesc: '父级继承与编译环境通道',
    upCtxScopeLabel: '父 Scope / Root 继承',
    upCtxScopeVal: 'inheritedStyle · 祖先 scopeChain',
    upCtxEnvLabel: '编译环境',
    upCtxEnvVal: 'nodeDistance · 子图元数 · preResolvedClipPath',
    selfName: 'WeaveScopeState',
    selfDesc: 'Scope 双向拓扑属性与发布槽',
    selfDepsVal: 'Map<WeaveEntry, Kind[]> · 子项 layout 与引用',
    selfReadsVal: 'WeaveReferenceRead[] · 放置与裁剪名称快照',
    selfCtxVal: 'inheritedStyle · scopeChain · layouts',
    selfConsVal: 'Set<WeaveEntry> · 订阅包络的外部消费者',
    selfPubVal: '已发布封闭子输出与局部聚合贡献',
    downDescName: '后代元素',
    downDescDesc: '进入前下发继承环境',
    downDescBody: '接收合并后的默认样式、主题与新变换链',
    downPathName: 'Path',
    downPathDesc: '外部连线端点消费',
    downPathBody: '按名称读取具名 Scope 包络作为连接边界',
    downRelName: 'Node / Coordinate / Scope',
    downRelDesc: '外部相对定位与裁剪引用',
    downRelBody: '引用本 Scope 包络位置、锚点或边界',
    downParentName: '父 Scope / Root',
    downParentDesc: '外层容器汇总',
    downParentBody: '收集本容器包络并直接复用封闭子输出',
  },
  en: {
    upElemName: 'Element Dependencies',
    upElemDesc: 'Child geometries & external targets',
    upElemLeafLabel: 'Child Node / Coordinate',
    upElemLeafVal: 'Contributes local geometry via layout channel',
    upElemSubLabel: 'Child Scope / Composite',
    upElemSubVal: 'Contributes child envelope & assembled output',
    upElemRefLabel: 'External named targets',
    upElemRefVal: 'Relative placement or clip reads reference geometry',
    upCtxName: 'Context Dependencies',
    upCtxDesc: 'Parent inheritance & compile context',
    upCtxScopeLabel: 'Parent Scope / Root',
    upCtxScopeVal: 'inheritedStyle · ancestor scopeChain',
    upCtxEnvLabel: 'Compile environment',
    upCtxEnvVal: 'nodeDistance · childCount · preResolvedClipPath',
    selfName: 'WeaveScopeState',
    selfDesc: 'Scope bidirectional topology & slots',
    selfDepsVal: 'Map<WeaveEntry, Kind[]> · child layout & reads',
    selfReadsVal: 'WeaveReferenceRead[] · placement & clip snapshots',
    selfCtxVal: 'inheritedStyle · scopeChain · layouts',
    selfConsVal: 'Set<WeaveEntry> · external envelope subscribers',
    selfPubVal: 'Closed published child subtree & contribution',
    downDescName: 'Descendants',
    downDescDesc: 'Pre-child inheritance push',
    downDescBody: 'Receive merged defaults, theme & composed transforms',
    downPathName: 'Path',
    downPathDesc: 'External connector endpoints',
    downPathBody: 'Reads named Scope envelope as connection boundary',
    downRelName: 'Node / Coordinate / Scope',
    downRelDesc: 'External relative placement',
    downRelBody: 'References this Scope envelope center or anchors',
    downParentName: 'Parent Scope / Root',
    downParentDesc: 'Enclosing container assembly',
    downParentBody: 'Collects envelope and reuses published child output',
  },
};
