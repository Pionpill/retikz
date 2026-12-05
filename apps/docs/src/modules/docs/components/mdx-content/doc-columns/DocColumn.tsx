import type { FC, ReactNode } from 'react';

import { cn } from '@/lib';

/** 单个并列分栏属性 */
export type DocColumnProps = {
  /** 分栏标题，不进入页面目录 */
  title?: string;
  /** 标题下方的一句话定位说明 */
  description?: string;
  /** 分栏正文（支持代码块、结构树或简短列表） */
  children: ReactNode;
};

/** 无外框的独立分栏单元，为嵌套代码块提供紧凑展示 */
export const DocColumn: FC<DocColumnProps> = props => {
  const { title, description, children } = props;
  const hasHeader = title !== undefined || description !== undefined;

  return (
    <div className="flex min-w-0 flex-col">
      {hasHeader ? (
        <div className="min-w-0">
          {title !== undefined ? (
            <div className="text-base leading-6 font-semibold text-foreground">{title}</div>
          ) : null}
          {description !== undefined ? (
            <p className="mt-1 text-sm leading-5 text-muted-foreground">{description}</p>
          ) : null}
        </div>
      ) : null}
      <div
        className={cn(
          'min-w-0 flex-1 text-sm leading-5.5 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&>p]:leading-5.5 [&>p+p]:mt-2.5 [&_.group]:my-0 [&_.group]:h-full [&_.group]:rounded-md [&_code]:text-[13px] [&_pre]:px-3 [&_pre]:py-2.5 [&_pre]:text-[13px] [&_pre]:leading-5 [&_[data-source-line]]:min-h-5',
          hasHeader && 'mt-3',
        )}
      >
        {children}
      </div>
    </div>
  );
};
