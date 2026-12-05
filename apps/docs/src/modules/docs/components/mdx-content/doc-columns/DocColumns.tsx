import type { FC, ReactNode } from 'react';
import { Children, isValidElement } from 'react';

import { cn } from '@/lib';

import type { DocColumnProps } from './DocColumn';

/** 分栏数量（支持 2–4 栏并列展示） */
export type DocColumnsCount = 2 | 3 | 4;

/** 多栏并列容器属性 */
export type DocColumnsProps = {
  /** 桌面端列数；省略时按子栏数量自动在 2–4 之间推断 */
  cols?: DocColumnsCount;
  /** 直接放置 DocColumn，正文由所在 MDX 页面编译 */
  children: ReactNode;
};

const COLS_CLASS: Record<DocColumnsCount, string> = {
  2: 'grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0 [&>*]:py-4 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0 md:[&>*]:px-5 md:[&>*]:py-0 md:[&>*:first-child]:pl-0 md:[&>*:last-child]:pr-0',
  3: 'grid-cols-1 divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0 [&>*]:py-4 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0 md:[&>*]:px-4 md:[&>*]:py-0 md:[&>*:first-child]:pl-0 md:[&>*:last-child]:pr-0',
  4: 'grid-cols-1 divide-y divide-border md:grid-cols-4 md:divide-x md:divide-y-0 [&>*]:py-4 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0 md:[&>*]:px-4 md:[&>*]:py-0 md:[&>*:first-child]:pl-0 md:[&>*:last-child]:pr-0',
};

const resolveColumnsCount = (cols: DocColumnsCount | undefined, children: ReactNode): DocColumnsCount => {
  if (cols !== undefined) return cols;
  const count = Children.toArray(children).filter(isValidElement<DocColumnProps>).length;
  if (count >= 4) return 4;
  if (count === 3) return 3;
  return 2;
};

/** 2–4 栏并列对照容器：桌面栏间以细竖线分隔，窄屏与移动端自动切为单列细横线 */
export const DocColumns: FC<DocColumnsProps> = props => {
  const { cols, children } = props;
  const resolvedCols = resolveColumnsCount(cols, children);

  return <div className={cn('my-6 grid min-w-0', COLS_CLASS[resolvedCols])}>{children}</div>;
};
