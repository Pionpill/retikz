import type { Lang } from '@/i18n';

/** Path 拓扑依赖关系 Block 图的双语文本 */
export const pathTopologyBlockI18n: Record<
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
    selfContribVal: string;
    downScopeName: string;
    downScopeDesc: string;
    downScopeBody: string;
    downSceneName: string;
    downSceneDesc: string;
    downSceneBody: string;
  }
> = {
  zh: {
    upElemName: '元素依赖',
    upElemDesc: 'output 阶段引用的命名目标',
    upElemNodeLabel: 'Node',
    upElemNodeVal: '读取中心、锚点或边界交点',
    upElemCoordLabel: 'Coordinate',
    upElemCoordVal: '读取命名参考点作为端点或途径点',
    upElemScopeLabel: 'Scope',
    upElemScopeVal: '读取具名 Scope 的包络边界',
    upElemCompLabel: 'Composite',
    upElemCompVal: '读取复合组件对外发布的命名几何',
    upCtxName: '上下文依赖',
    upCtxDesc: '解析默认值与编译环境通道',
    upCtxScopeLabel: 'Scope 依赖',
    upCtxScopeVal: 'defaults.path · theme.mode · 祖先 scopeChain',
    upCtxEnvLabel: '编译环境',
    upCtxEnvVal: 'nodeDistance · measureText · registries',
    selfName: 'WeavePathState',
    selfDesc: 'Path 条目拓扑属性与输出通道',
    selfDepsVal: 'Map<WeaveEntry, Kind[]> · 上游目标与读取粒度',
    selfReadsVal: 'WeaveReferenceRead[] · output 阶段绑定快照',
    selfCtxVal: 'pathDefaults · mode · scopeChain',
    selfConsVal: 'Set<WeaveEntry> · 空（自身不发布名称）',
    selfContribVal: '描边 / 箭头 / 标签图元与包围盒',
    downScopeName: 'Scope',
    downScopeDesc: '直接父容器汇总',
    downScopeBody: '收集路径图元、应用 clip 裁剪并组装局部输出',
    downSceneName: 'Scene',
    downSceneDesc: '根场景最终产出',
    downSceneBody: '合并绘制顺序并参与整图最终包围盒计算',
  },
  en: {
    upElemName: 'Element Dependencies',
    upElemDesc: 'Named targets in output phase',
    upElemNodeLabel: 'Node',
    upElemNodeVal: 'Reads center, anchor, or boundary for clipping',
    upElemCoordLabel: 'Coordinate',
    upElemCoordVal: 'Reads named point as endpoint or waypoint',
    upElemScopeLabel: 'Scope',
    upElemScopeVal: 'Reads named Scope envelope boundary',
    upElemCompLabel: 'Composite',
    upElemCompVal: 'Reads named geometry published by Composite',
    upCtxName: 'Context Dependencies',
    upCtxDesc: 'Resolve defaults & compile context',
    upCtxScopeLabel: 'Scope inheritance',
    upCtxScopeVal: 'defaults.path · theme.mode · ancestor scopeChain',
    upCtxEnvLabel: 'Compile environment',
    upCtxEnvVal: 'nodeDistance · measureText · registries',
    selfName: 'WeavePathState',
    selfDesc: 'Path entry topology & output slots',
    selfDepsVal: 'Map<WeaveEntry, Kind[]> · targets & granularities',
    selfReadsVal: 'WeaveReferenceRead[] · output-phase snapshots',
    selfCtxVal: 'pathDefaults · mode · scopeChain',
    selfConsVal: 'Set<WeaveEntry> · empty (publishes no names)',
    selfContribVal: 'Stroke / arrow / label primitives & bounds',
    downScopeName: 'Scope',
    downScopeDesc: 'Enclosing container assembly',
    downScopeBody: 'Collects path primitives, applies clip & assembles output',
    downSceneName: 'Scene',
    downSceneDesc: 'Root scene final output',
    downSceneBody: 'Merges draw order and updates overall scene bounds',
  },
};
