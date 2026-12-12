import type { PropertyPath } from '@retikz/foundation';

import type { BlockPart } from './schema';

/**
 * 遍历并映射 Block 结构部件中所有子节点绘图槽，保留其余纯文本与布局属性不变
 * @description 参与映射的槽位包括容器的 `children`、头部区域的 `prefix` 与 `suffix`，以及分区中非字符串形式的 `summary`；
 * `blockTitle`、`blockDescription` 和 `blockField` 不含子图槽位，直接原样返回
 * @template TChild 输入部件中的子节点类型
 * @template TResult 映射回调返回的新子节点类型
 * @param part 待遍历的 Block 结构部件
 * @param map 子节点映射回调，接收当前子节点及其相对 `part` 的属性路径
 * @returns 子节点已替换为映射结果的新 Block 结构部件
 */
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
