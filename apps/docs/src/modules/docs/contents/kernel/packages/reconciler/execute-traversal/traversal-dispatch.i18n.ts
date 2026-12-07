import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** 遍历与元素组装分发 Block 图的多语言文本 */
export const traversalDispatchI18n: Record<
  Lang,
  {
    execDesc: string;
    execBody: ReadonlyArray<FunctionBodyItem<never>>;
    scopeDesc: string;
    scopeBody: ReadonlyArray<FunctionBodyItem<never>>;
    nodeDesc: string;
    nodeBody: ReadonlyArray<FunctionBodyItem<never>>;
    coordDesc: string;
    coordBody: ReadonlyArray<FunctionBodyItem<never>>;
    pathDesc: string;
    pathBody: ReadonlyArray<FunctionBodyItem<never>>;
    stateDesc: string;
  }
> = {
  zh: {
    execDesc: '按声明类型把子项分发给对应访问器',
    execBody: [
      { id: 'td-b-scope', label: 'scope', value: '建立子执行帧，按需压入局部名称帧' },
      { id: 'td-b-node', label: 'node', value: '立即解析编译并写入图元、布局与名称' },
      { id: 'td-b-coord', label: 'coordinate', value: '只登记命名位置与布局，不发射图元' },
      { id: 'td-b-path', label: 'path', value: '图元位先占位，收尾时再回填真实图元' },
      { label: 'composite', value: '转交 compileComposite（见下一篇）' },
    ],
    scopeDesc: '嵌套子树三阶段编排',
    scopeBody: [
      { label: 'enter / children', value: '合并继承、追加前置变换、递归子项' },
      { label: 'project / paths', value: '补插后置变换、升级占位、回填路径' },
      { label: 'dispose → publish', value: '弹帧退出，打包 Group 并合入父层' },
    ],
    nodeDesc: '节点求解与多路写入',
    nodeBody: [
      { label: 'resolve / compile', value: '由 Core 产出几何、边界与图元' },
      { label: 'assembleNode', value: '登记 id/aliasIds，写图元与对齐引导' },
    ],
    coordDesc: '纯定位锚点登记',
    coordBody: [{ label: 'assembleCoordinate', value: '投影全局点写入名称帧与 geometries' }],
    pathDesc: '占位入队、延后求值与原位回填',
    pathBody: [
      { label: 'queuePathChild', value: '压入 PATH_PLACEHOLDER 与待求值任务' },
      { label: 'flush → assemblePaths', value: 'resolving 阶段求端点，再原位展开图元' },
    ],
    stateDesc: '当前子树帧收集的同层中间产物',
  },
  en: {
    execDesc: 'Dispatches each child declaration by kind',
    execBody: [
      { id: 'td-b-scope', label: 'scope', value: 'Opens child frame and optional local namespace' },
      { id: 'td-b-node', label: 'node', value: 'Compiles immediately into primitives, layout & names' },
      { id: 'td-b-coord', label: 'coordinate', value: 'Registers named position & layout, no primitives' },
      { id: 'td-b-path', label: 'path', value: 'Reserves primitive slot; backfills on flush' },
      { label: 'composite', value: 'Delegates to compileComposite (next page)' },
    ],
    scopeDesc: 'Three-phase nested subtree orchestration',
    scopeBody: [
      { label: 'enter / children', value: 'Merge inheritance, append pre-transforms, walk children' },
      { label: 'project / paths', value: 'Insert post-transforms, upgrade placeholder, flush paths' },
      { label: 'dispose → publish', value: 'Pop frame, emit Group primitive, merge into parent' },
    ],
    nodeDesc: 'Node compile & multi-channel assembly',
    nodeBody: [
      { label: 'resolve / compile', value: 'Core computes geometry, boundary & primitives' },
      { label: 'assembleNode', value: 'Registers id/aliasIds, writes primitives & guides' },
    ],
    coordDesc: 'Position-only anchor registration',
    coordBody: [{ label: 'assembleCoordinate', value: 'Projects global point into namespace & geometries' }],
    pathDesc: 'Slot reservation, deferred eval & backfill',
    pathBody: [
      { label: 'queuePathChild', value: 'Pushes PATH_PLACEHOLDER & queues pending task' },
      { label: 'flush → assemblePaths', value: 'Resolves endpoints in resolving phase, then splices slots' },
    ],
    stateDesc: 'Intermediate outputs collected for the active subtree',
  },
};
