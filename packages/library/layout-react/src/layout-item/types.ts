import type { RequireExactlyOne } from '@retikz/foundation';
import type { InputEmbedContribution } from '@retikz/vanilla';
import type { ReactNode } from 'react';

/** 布局子项的内容来源，必须在 `children` 与 `ir` 中二选一且仅提供其一 */
export type LayoutItemChildSource = RequireExactlyOne<{
  /** 放入当前布局槽位的单个可绘制 JSX 子元素（如 `<Node>`、`<Scope>` 或嵌套布局），与 `ir` 互斥 */
  readonly children: ReactNode;
  /** 直接传入已构建的 Core IR 子图形节点，与 `children` 互斥 */
  readonly ir: InputEmbedContribution['node'];
}>;
