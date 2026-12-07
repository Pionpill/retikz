import type { Lang } from '@/i18n';

/** Composite 拓扑依赖关系 Block 图的双语文本 */
export const compositeTopologyBlockI18n: Record<
  Lang,
  {
    upCtxName: string;
    upCtxDesc: string;
    upCtxScopeLabel: string;
    upCtxScopeVal: string;
    upCtxEnvLabel: string;
    upCtxEnvVal: string;
    upElemName: string;
    upElemDesc: string;
    upElemLeafLabel: string;
    upElemLeafVal: string;
    upElemScopeLabel: string;
    upElemScopeVal: string;
    upElemCompLabel: string;
    upElemCompVal: string;
    selfName: string;
    selfDesc: string;
    selfCtxVal: string;
    selfDepsVal: string;
    selfReadsVal: string;
    selfConsVal: string;
    selfContribVal: string;
    downPathName: string;
    downPathDesc: string;
    downPathBody: string;
    downRelName: string;
    downRelDesc: string;
    downRelBody: string;
    downCompName: string;
    downCompDesc: string;
    downCompBody: string;
    downParentName: string;
    downParentDesc: string;
    downParentBody: string;
  }
> = {
  zh: {
    upCtxName: '上下文依赖',
    upCtxDesc: '祖先继承环境与运行时输入通道',
    upCtxScopeLabel: 'Scope 依赖',
    upCtxScopeVal: 'defaults · theme · 祖先 scopeChain',
    upCtxEnvLabel: '编译环境',
    upCtxEnvVal: '父布局 proposal · 输入绑定 bindings · 宿主能力',
    upElemName: '元素依赖',
    upElemDesc: 'prepare / output 阶段引用的命名生产者',
    upElemLeafLabel: 'Node / Coordinate',
    upElemLeafVal: '读取外部节点或坐标的位置、锚点与边界',
    upElemScopeLabel: 'Scope',
    upElemScopeVal: '读取外部具名 Scope 的包络几何',
    upElemCompLabel: 'Composite',
    upElemCompVal: '跨实例读取其他复合组件发布的命名绑定',
    selfName: 'WeaveCompositeState',
    selfDesc: 'Composite 不透明更新边界与拓扑槽',
    selfCtxVal: 'origin.context · proposal · bindings',
    selfDepsVal: 'Map<WeaveEntry, Kind[]> · 上游生产者与粒度',
    selfReadsVal: 'WeaveReferenceRead[] · prepare / output 快照',
    selfConsVal: 'Set<WeaveEntry> · 订阅生成名称的下游条目',
    selfContribVal: '整块图元、局部几何、命名绑定与 artifacts',
    downPathName: 'Path',
    downPathDesc: '连线端点与途径目标',
    downPathBody: '按生成名称读取节点或坐标位置与边界交点',
    downRelName: 'Node / Coordinate',
    downRelDesc: '后续相对定位元素',
    downRelBody: '引用本实例发布的生成名称作为定位参考',
    downCompName: 'Composite',
    downCompDesc: '跨边界引用复合组件',
    downCompBody: '经外部名称读取或输入绑定响应本实例产出变化',
    downParentName: '父 Scope / Root',
    downParentDesc: '外层容器包络与输出汇总',
    downParentBody: '准备期收集局部几何算包络，输出期汇总图元与 artifacts',
  },
  en: {
    upCtxName: 'Context Dependencies',
    upCtxDesc: 'Ancestor context & runtime bindings',
    upCtxScopeLabel: 'Scope inheritance',
    upCtxScopeVal: 'defaults · theme · ancestor scopeChain',
    upCtxEnvLabel: 'Compile environment',
    upCtxEnvVal: 'Parent proposal · input bindings · host capabilities',
    upElemName: 'Element Dependencies',
    upElemDesc: 'Named producers read in prepare / output',
    upElemLeafLabel: 'Node / Coordinate',
    upElemLeafVal: 'Reads external position, anchor, or boundary',
    upElemScopeLabel: 'Scope',
    upElemScopeVal: 'Reads external named Scope envelope geometry',
    upElemCompLabel: 'Composite',
    upElemCompVal: 'Reads generated bindings from peer Composites',
    selfName: 'WeaveCompositeState',
    selfDesc: 'Opaque Composite boundary & topology slots',
    selfCtxVal: 'origin.context · proposal · bindings',
    selfDepsVal: 'Map<WeaveEntry, Kind[]> · producers & granularities',
    selfReadsVal: 'WeaveReferenceRead[] · prepare / output snapshots',
    selfConsVal: 'Set<WeaveEntry> · downstream name subscribers',
    selfContribVal: 'Primitives, local geometry, bindings & artifacts',
    downPathName: 'Path',
    downPathDesc: 'Connector endpoints & targets',
    downPathBody: 'Reads published generated names for endpoints & clipping',
    downRelName: 'Node / Coordinate',
    downRelDesc: 'Later relative-positioned entries',
    downRelBody: 'References published generated names for placement',
    downCompName: 'Composite',
    downCompDesc: 'Peer bound composites',
    downCompBody: 'Reacts to published output via reads or input bindings',
    downParentName: 'Parent Scope / Root',
    downParentDesc: 'Envelope & output assembly',
    downParentBody: 'Uses local geometry for envelope; merges primitives & artifacts',
  },
};
