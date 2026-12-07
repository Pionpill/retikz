import type { Lang } from '@/i18n';

/** Node 拓扑依赖关系 Block 图的双语文本 */
export const nodeTopologyBlockI18n: Record<
  Lang,
  {
    upElemName: string;
    upElemDesc: string;
    upElemNodeLabel: string;
    upElemNodeVal: string;
    upElemCoordLabel: string;
    upElemCoordVal: string;
    upElemScopeLabel: string;
    upElemScopeVal: string;
    upElemCompLabel: string;
    upElemCompVal: string;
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
    downPathName: string;
    downPathDesc: string;
    downPathBody: string;
    downRelName: string;
    downRelDesc: string;
    downRelBody: string;
    downScopeName: string;
    downScopeDesc: string;
    downScopeBody: string;
    downCompName: string;
    downCompDesc: string;
    downCompBody: string;
  }
> = {
  zh: {
    upElemName: '元素依赖',
    upElemDesc: '定位表达式引用的命名生产者',
    upElemNodeLabel: 'Node',
    upElemNodeVal: '相对定位读取中心、锚点或边界',
    upElemCoordLabel: 'Coordinate',
    upElemCoordVal: '相对定位或极坐标原点读取参考点',
    upElemScopeLabel: 'Scope',
    upElemScopeVal: '相对定位读取具名 Scope 包络',
    upElemCompLabel: 'Composite',
    upElemCompVal: '读取复合组件对外发布的命名几何',
    upCtxName: '上下文依赖',
    upCtxDesc: '解析默认值与编译环境通道',
    upCtxScopeLabel: 'Scope 依赖',
    upCtxScopeVal: 'defaults.node · theme.mode · 祖先 scopeChain',
    upCtxEnvLabel: '编译环境',
    upCtxEnvVal: '父布局 proposal · nodeDistance · measureText',
    selfName: 'WeaveNodeState',
    selfDesc: 'Node 条目拓扑属性与上下文槽',
    selfDepsVal: 'Map<WeaveEntry, Kind[]> · 上游生产者与读取粒度',
    selfReadsVal: 'WeaveReferenceRead[] · 名称绑定与几何快照',
    selfCtxVal: 'nodeDefaults · mode · scopeChain · proposal',
    selfConsVal: 'Set<WeaveEntry> · 订阅本节点的下游条目',
    downPathName: 'Path',
    downPathDesc: '连线端点与途径目标',
    downPathBody: '读取中心、锚点或边界交点，计算起终点与裁断',
    downRelName: 'Node / Coordinate',
    downRelDesc: '后续相对定位元素',
    downRelBody: '引用本节点名称作为定位或极坐标参考目标',
    downScopeName: 'Scope',
    downScopeDesc: '直接父容器与具名定位',
    downScopeBody: '按 layout 通道收集包围盒计算包络并汇总输出',
    downCompName: 'Composite',
    downCompDesc: '跨边界引用复合组件',
    downCompBody: '通过外部名称引用或输入绑定响应本节点几何变化',
  },
  en: {
    upElemName: 'Element Dependencies',
    upElemDesc: 'Named positioning producers',
    upElemNodeLabel: 'Node',
    upElemNodeVal: 'Relative position reads center, anchor, or boundary',
    upElemCoordLabel: 'Coordinate',
    upElemCoordVal: 'Relative position or polar origin reads point',
    upElemScopeLabel: 'Scope',
    upElemScopeVal: 'Relative position reads named Scope envelope',
    upElemCompLabel: 'Composite',
    upElemCompVal: 'Reads named geometry published by Composite',
    upCtxName: 'Context Dependencies',
    upCtxDesc: 'Resolve defaults & compile context',
    upCtxScopeLabel: 'Scope inheritance',
    upCtxScopeVal: 'defaults.node · theme.mode · ancestor scopeChain',
    upCtxEnvLabel: 'Compile environment',
    upCtxEnvVal: 'Parent proposal · nodeDistance · measureText',
    selfName: 'WeaveNodeState',
    selfDesc: 'Node entry topology & context slots',
    selfDepsVal: 'Map<WeaveEntry, Kind[]> · producers & granularities',
    selfReadsVal: 'WeaveReferenceRead[] · bindings & geometry snapshots',
    selfCtxVal: 'nodeDefaults · mode · scopeChain · proposal',
    selfConsVal: 'Set<WeaveEntry> · subscribed downstream entries',
    downPathName: 'Path',
    downPathDesc: 'Connector endpoints & targets',
    downPathBody: 'Reads center, anchor, or boundary for clipping',
    downRelName: 'Node / Coordinate',
    downRelDesc: 'Later relative-positioned entries',
    downRelBody: 'References this node for relative or polar placement',
    downScopeName: 'Scope',
    downScopeDesc: 'Enclosing container & envelope',
    downScopeBody: 'Collects local bounds via layout channel for envelope',
    downCompName: 'Composite',
    downCompDesc: 'Externally bound composites',
    downCompBody: 'Reacts to node geometry via reads or input bindings',
  },
};
