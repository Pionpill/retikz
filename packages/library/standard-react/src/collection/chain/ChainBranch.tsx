import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import { invalidCellAuthoring } from '../cell';

/** 并行块内单条有序支路的配置属性，用于承载该支路下的链式单元与嵌套并行块 */
export type ChainBranchProps = {
  /** 当前支路中按顺序连接的 `ChainCell` 与嵌套 `ChainParallel` 子节点（允许通过 `Fragment` 分组） */
  children?: ReactNode;
};

/**
 * 在 `ChainParallel` 内声明一条有序并行支路的标记组件，其子节点按顺序连接并支持继续嵌套 `ChainParallel`
 * @description 必须作为 `ChainParallel` 的直属子节点使用（允许通过 `Fragment` 分组），支路内仅接受 `ChainCell` 与 `ChainParallel`
 * @throws {RetikzStandardError} 脱离直属 `ChainParallel` 容器直接渲染时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const ChainBranch: FC<ChainBranchProps> = () =>
  invalidCellAuthoring('ChainBranch must be a direct child of ChainParallel.');
ChainBranch.displayName = StandardDisplayName.ChainBranch;
