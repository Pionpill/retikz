import type { InputTableDetailColumn } from '@retikz/table';
import type { ReactElement, ReactNode } from 'react';
import { isValidElement } from 'react';

import { RetikzTableReactError } from '../error';
import { visitTableChildren } from './child-traversal';
import type { DetailColumnProps } from './DetailColumn';
import { DetailColumn } from './DetailColumn';

/**
 * 从 JSX 子节点中的 `<DetailColumn>` 声明收集有序明细列配置
 *
 * @param children 传给 `<DetailTable>` 的 React 子节点
 * @returns 按声明顺序排列的明细列输入列表
 * @throws {RetikzTableReactError} 当子节点包含非 `<DetailColumn>` 元素或未声明任何列时抛出
 */
export const buildDetailColumns = (children: ReactNode): Array<InputTableDetailColumn> => {
  // 判断节点是否为 DetailColumn 声明标记
  const isDetailColumnElement = (child: ReactNode): child is ReactElement<DetailColumnProps, typeof DetailColumn> =>
    isValidElement(child) && child.type === DetailColumn;

  const columns: Array<InputTableDetailColumn> = [];
  visitTableChildren(children, child => {
    if (!isDetailColumnElement(child)) {
      throw new RetikzTableReactError('table react: DetailTable children only accept DetailColumn');
    }

    columns.push({ ...child.props });
  });
  if (columns.length === 0) {
    throw new RetikzTableReactError('table react: DetailTable children require at least one DetailColumn');
  }

  return columns;
};
