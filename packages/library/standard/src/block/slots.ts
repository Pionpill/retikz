import type { PropertyPath } from '@retikz/foundation';

import type { BlockPart } from './builders';

/** 仅映射绘图槽；普通字符串和布局属性不参与宿主遍历。 */
export function mapBlockChildren<TChild, TResult>(
  part: BlockPart<TChild>,
  map: (child: TChild, path: PropertyPath) => TResult,
): BlockPart<TResult> {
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
        ...list(children),
      };
    }
    case 'blockHeader': {
      const { children, prefix, suffix, ...props } = part;
      return {
        ...props,
        ...(prefix == null ? {} : { prefix: map(prefix, ['prefix']) }),
        ...list(children),
        ...(suffix == null ? {} : { suffix: map(suffix, ['suffix']) }),
      };
    }
    default: {
      const { children, ...props } = part;
      return { ...props, ...list(children) };
    }
  }
  function list(children: Array<TChild> | undefined) {
    return children === undefined ? {} : { children: children.map((child, i) => map(child, ['children', i])) };
  }
}
