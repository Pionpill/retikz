import type { InputChainConnection } from '@retikz/standard-vanilla/collection';
import type { IRChainParallel } from '@retikz/standard/collection';
import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import { invalidCellAuthoring } from '../cell';

/** 并行分叉块 `ChainParallel` 的配置属性，用于局部覆盖块内排布与默认连线并声明各条并行支路 */
export type ChainParallelProps = {
  /** 当前并行块的局部排布覆盖配置，未指定的字段沿用外层 `Chain` 设置 */
  layout?: IRChainParallel['layout'];
  /** 当前并行块内连接线的默认覆盖配置，支持 Vanilla 箭头方向简写 */
  defaultConnection?: InputChainConnection;
  /** 由 `ChainBranch` 组成的有序并行支路声明（允许通过 `Fragment` 分组），至少包含两条非空支路 */
  children?: ReactNode;
};

/**
 * 在 `Chain` 或 `ChainBranch` 中声明结构化并行分叉与汇合区块的标记组件
 * @description 必须作为 `Chain` 或 `ChainBranch` 的直属子节点使用，且其直属子节点仅接受 `ChainBranch`（允许通过 `Fragment` 分组）；并行块前后需紧邻单元格
 * @throws {RetikzStandardError} 脱离直属 `Chain` 或 `ChainBranch` 容器直接渲染时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const ChainParallel: FC<ChainParallelProps> = () =>
  invalidCellAuthoring('ChainParallel must be a direct child of Chain or ChainBranch.');
ChainParallel.displayName = StandardDisplayName.ChainParallel;
