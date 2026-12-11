import type { IRBranchDiagram } from '@retikz/diagram/branch';

import type { InputBranchDiagram } from './types';

/**
 * 将 Vanilla 分支图输入补全固定标识并组装为 `IRBranchDiagram`
 *
 * @param input 省略 `namespace` 与 `type` 的分支图输入
 * @returns 带 `namespace: 'diagram'` 与 `type: 'branch'` 的分支图 IR
 */
export const normalizeBranchDiagram = (input: InputBranchDiagram): IRBranchDiagram => ({
  namespace: 'diagram',
  type: 'branch',
  ...input,
});
