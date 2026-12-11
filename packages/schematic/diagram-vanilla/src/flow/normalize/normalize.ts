import type { IRFlowDiagram } from '@retikz/diagram/flow';

import type { InputFlowDiagram } from './types';

/**
 * 将 Vanilla 流程图输入补全固定标识并浅拷贝各目录与子元素数组，组装为 `IRFlowDiagram`
 *
 * @param input 省略 `namespace` 与 `type` 的流程图输入
 * @returns 带 `namespace: 'diagram'` 与 `type: 'flow'` 的流程图 IR
 */
export const normalizeFlowDiagram = (input: InputFlowDiagram): IRFlowDiagram => {
  const { entities, groups, layouts, relations, children, ...root } = input;
  return {
    namespace: 'diagram',
    type: 'flow',
    ...root,
    entities: [...entities],
    ...(groups !== undefined ? { groups: groups.map(group => ({ ...group, children: [...group.children] })) } : {}),
    ...(layouts !== undefined
      ? { layouts: layouts.map(layout => ({ ...layout, children: [...layout.children] })) }
      : {}),
    ...(relations === undefined ? {} : { relations: [...relations] }),
    children: [...children],
  };
};
