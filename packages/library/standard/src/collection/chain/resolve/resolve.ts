import type { PropertyPath } from '@retikz/foundation';
import { mergeDefinedProperties } from '@retikz/foundation';

import { createDataCell, DataExpandSchema } from '../../_cell/data';
import { resolveCell } from '../../_cell/resolve';
import { ChainParallelLayoutSchema, ChainLayoutSchema, ChainConnectionSchema } from '../schema';
import type { IRChain, IRChainItem, IRChainConnection, IRChainSkeleton } from '../schema';
import type { CanonicalChain, CanonicalChainConnection, CanonicalChainItem, CanonicalChainLayout } from './types';

/**
 * 合并当前层级与父级的连接配置，并补齐默认路由、描边色与终点箭头
 * @description 仅当路由为 `'-|-'` 或 `'|-|'` 且未切换路由类型时才继承父级 `fraction`；`path` 下的数组属性（如 `marks`）由子级显式值整体替换
 * @param source 当前层级的稀疏连接配置
 * @param parent 父级已完成解析的连接配置
 * @returns 补齐默认值后的规范化连接配置
 */
const resolveConnection = (
  source: IRChainConnection | undefined,
  parent?: CanonicalChainConnection,
): CanonicalChainConnection => {
  const route = source?.route ?? parent?.route ?? ChainConnectionSchema.options[0].shape.route.parse(undefined);
  const path: CanonicalChainConnection['path'] = {
    ...mergeDefinedProperties([parent?.path, source?.path]),
    style: mergeDefinedProperties([{ stroke: 'currentColor' }, parent?.path.style, source?.path?.style]),
    arrow: source?.path?.arrow ?? parent?.path.arrow ?? { end: {} },
  };

  if (route === '-|-' || route === '|-|') {
    const fraction =
      source?.fraction ??
      (source?.route === undefined || source.route === parent?.route ? parent?.fraction : undefined);
    return { route, ...(fraction === undefined ? {} : { fraction }), path };
  }

  return { route, path };
};

/**
 * 将链式复合组件的源声明规范化为完整的编译输入模型
 * @description 会统一展开 `items`、`data` 或 `skeleton` 三种互斥内容入口，并沿串并联树递归继承与补齐布局参数、连接配置及单元格样式
 * @param source 原始链式复合组件声明
 * @returns 保留串并联结构且已补齐全部默认值的规范化链模型
 */
export const resolveChain = (source: IRChain): CanonicalChain => {
  // 将骨架项递归转换为链项：空字符串转为空单元格，非空字符串保留为文本，分支对象展开为并行块
  const skeletonItems = (items: NonNullable<IRChainSkeleton['items']>): Array<IRChainItem> =>
    items.map(item =>
      typeof item === 'string'
        ? item === ''
          ? { kind: 'cell' }
          : item
        : { kind: 'parallel', branches: item.branches.map(branchItems => ({ items: skeletonItems(branchItems) })) },
    );

  const resolveLayout = (value: IRChain['layout']): CanonicalChainLayout => ({
    gap: value?.gap ?? ChainParallelLayoutSchema.shape.gap.parse(undefined),
    branchGap: value?.branchGap ?? ChainParallelLayoutSchema.shape.branchGap.parse(undefined),
    branchAlign: value?.branchAlign ?? ChainParallelLayoutSchema.shape.branchAlign.parse(undefined),
    spacing: value?.spacing ?? ChainParallelLayoutSchema.shape.spacing.parse(undefined),
    justify: value?.justify ?? ChainParallelLayoutSchema.shape.justify.parse(undefined),
  });
  const layout = resolveLayout(source.layout);

  const connection = resolveConnection(source.defaultConnection);
  const visit = (
    items: Array<IRChainItem>,
    parentLayout: CanonicalChainLayout,
    parentConnection: CanonicalChainConnection,
    path?: PropertyPath,
  ): Array<CanonicalChainItem> =>
    items.map((item, index) => {
      if (typeof item === 'string' || item.kind === 'cell')
        return {
          kind: 'cell',
          cell: resolveCell(item, {
            contentPath: path && [...path, index, 'content'],
            overallStyle: source.defaultCell?.style,
            overallLayout: source.defaultCell?.layout,
          }),
        };

      const nestedLayout = resolveLayout(mergeDefinedProperties([parentLayout, item.layout]));
      const nestedConnection = resolveConnection(item.defaultConnection, parentConnection);

      return {
        kind: 'parallel',
        layout: nestedLayout,
        connection: nestedConnection,
        branches: item.branches.map((branch, b) =>
          visit(branch.items, nestedLayout, nestedConnection, path && [...path, index, 'branches', b, 'items']),
        ),
      };
    });

  const skeleton = source.skeleton;
  const items: Array<IRChainItem> =
    skeleton !== undefined
      ? skeleton.items !== undefined
        ? skeletonItems(skeleton.items)
        : skeleton.labels !== undefined
          ? skeletonItems(skeleton.labels)
          : Array.from({ length: skeleton.count }, () => ({ kind: 'cell' }))
      : source.data !== undefined
        ? source.data.map(value => ({
            kind: 'cell',
            ...createDataCell(value, source.dataExpand ?? DataExpandSchema.parse(undefined)),
          }))
        : source.items;

  return {
    items: visit(items, layout, connection, source.items === undefined ? undefined : ['items']),
    layout,
    connection,
    direction: source.layout?.direction ?? ChainLayoutSchema.shape.direction.parse(undefined),
  };
};
