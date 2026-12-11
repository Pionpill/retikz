import type { ReactNode } from 'react';
import { Children, Fragment, isValidElement } from 'react';

/** 表格声明子节点遍历回调 */
type TableChildVisitor = (child: ReactNode) => void;

/**
 * 按 JSX 声明顺序递归遍历表格子节点，自动展开 `Fragment` 并跳过布尔值与空节点
 *
 * @param children 待遍历的 React 子节点
 * @param visit 对每个有效子节点调用的访问函数
 */
export const visitTableChildren = (children: ReactNode, visit: TableChildVisitor): void => {
  Children.forEach(children, child => {
    if (child === null || child === undefined || typeof child === 'boolean') return;
    if (isValidElement(child) && child.type === Fragment) {
      visitTableChildren(child.props.children, visit);
      return;
    }

    visit(child);
  });
};
