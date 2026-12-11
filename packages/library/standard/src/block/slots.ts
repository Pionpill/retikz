import type { PropertyPath } from '@retikz/foundation';

import type { BlockPart } from './schema';

/** 仅映射绘图槽；普通字符串和布局属性不参与宿主遍历 */
export const mapBlockChildren = <TChild, TResult>(
  part: BlockPart<TChild>,
  map: (child: TChild, path: PropertyPath) => TResult,
): BlockPart<TResult> => {
  const mapChildrenList = (children: Array<TChild> | undefined) =>
    children === undefined ? {} : { children: children.map((child, index) => map(child, ['children', index])) };

  switch (part.type) {
    case 'blockTitle':
    case 'blockDescription':
    case 'blockField':
      return part;
    case 'blockSection': {
      const { children, summary, ...props } = part;
      return {
        ...props,
        ...(summary === undefined
          ? {}
          : { summary: typeof summary === 'string' ? summary : map(summary, ['summary']) }),
        ...mapChildrenList(children),
      };
    }
    case 'blockHeader': {
      const { children, prefix, suffix, ...props } = part;
      return {
        ...props,
        ...(prefix == null ? {} : { prefix: map(prefix, ['prefix']) }),
        ...mapChildrenList(children),
        ...(suffix == null ? {} : { suffix: map(suffix, ['suffix']) }),
      };
    }
    default: {
      const { children, ...props } = part;
      return { ...props, ...mapChildrenList(children) };
    }
  }
};
