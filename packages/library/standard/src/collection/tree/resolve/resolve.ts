import type { IRNode } from '@retikz/core';
import { mergeDefinedProperties } from '@retikz/foundation';

import { TreeLayoutSchema, TreeNodeDefaultsSchema, TreeConnectionDefaultsSchema } from '../schema';
import type { IRTree, IRTreeConnection, IRTreeItem } from '../schema';
import type { CanonicalTree, CanonicalTreeConnection, CanonicalTreeItem } from './types';

/**
 * 合并树级别的默认连线配置与当前节点的局部连线覆盖，并补齐路径默认外观
 * @description 当节点将 `route` 切换为不同类型或非三段折线时，不继承父级配置的 `fraction`
 * @param root 树级别的默认连线配置，`false` 表示默认隐藏连线
 * @param local 当前节点的局部连线覆盖，`false` 表示隐藏当前入边
 * @returns 规范化后的连线配置，或 `false` 表示不绘制该连线
 */
const resolveConnection = (
  root: IRTreeConnection | false | undefined,
  local?: IRTreeConnection | false,
): CanonicalTreeConnection | false => {
  if (local === false || (local === undefined && root === false)) return false;
  const parent = root === false ? undefined : root;
  const route = local?.route ?? parent?.route;
  const path = {
    ...parent?.path,
    ...local?.path,
    style: mergeDefinedProperties([parent?.path?.style ?? {}, local?.path?.style ?? {}]),
    marks: local?.path?.marks ?? parent?.path?.marks,
  };
  const fraction =
    route === '-|-' || route === '|-|'
      ? (local?.fraction ??
        (local?.route === undefined || local.route === parent?.route ? parent?.fraction : undefined))
      : undefined;
  const defaults = TreeConnectionDefaultsSchema.options[0].shape;
  const styleDefaults = defaults.path.shape.style.shape;
  const resolvedPath = {
    ...path,
    style: {
      ...path.style,
      stroke: path.style.stroke ?? styleDefaults.stroke.parse(undefined),
      strokeWidth: path.style.strokeWidth ?? styleDefaults.strokeWidth.parse(undefined),
      fill: path.style.fill ?? styleDefaults.fill.parse(undefined),
    },
    marks: path.marks ?? defaults.path.shape.marks.parse(undefined),
  };
  return route === '-|-' || route === '|-|'
    ? { route, path: resolvedPath, ...(fraction === undefined ? {} : { fraction }) }
    : { route: route ?? defaults.route.parse(undefined), path: resolvedPath };
};

/**
 * 将树声明递归解析为规范化树模型，统一转换纯文本叶节点与对象节点，合并全局与局部节点样式及连线配置，同时保留 `null` 空子槽与显式节点 `id`
 * @param source 树组件的声明对象
 * @returns 规范化后的树模型，供树布局编译管线直接测量与排布
 */
export const resolveTree = (source: IRTree): CanonicalTree => {
  const { root, defaultNode: node, defaultConnection: connection, layout, label, namespace, type, ...scope } = source;
  void namespace;
  void type;
  const makeNode = (item?: Exclude<IRTreeItem, string>): IRNode => {
    const style = mergeDefinedProperties([node?.style ?? {}, item?.node?.style ?? {}]);
    const nodeLayout = mergeDefinedProperties([node?.layout ?? {}, item?.node?.layout ?? {}]);
    const defaults = TreeNodeDefaultsSchema.shape;
    return {
      type: 'node',
      ...(item?.id === undefined ? {} : { id: item.id }),
      shape: item?.node?.shape ?? node?.shape ?? defaults.shape.parse(undefined),
      style: {
        ...style,
        stroke: style.stroke ?? defaults.style.shape.stroke.parse(undefined),
        strokeWidth: style.strokeWidth ?? defaults.style.shape.strokeWidth.parse(undefined),
        fill: style.fill ?? defaults.style.shape.fill.parse(undefined),
      },
      layout: {
        ...nodeLayout,
        minimumSize: nodeLayout.minimumSize ?? defaults.layout.shape.minimumSize.parse(undefined),
        padding: nodeLayout.padding ?? defaults.layout.shape.padding.parse(undefined),
        margin: nodeLayout.margin ?? defaults.layout.shape.margin.parse(undefined),
      },
      ...(item?.content === undefined || item.content === '' ? {} : { text: item.content }),
    };
  };
  const explicit = (item: IRTreeItem | null): CanonicalTreeItem | null => {
    if (item === null) return null;
    const branch = typeof item === 'string' ? { content: item } : item;
    return {
      node: makeNode(branch),
      connection: resolveConnection(connection, branch.connection),
      children: (branch.children ?? []).map(explicit),
    };
  };
  return {
    root: explicit(root),
    emptyNode: makeNode(),
    layout: {
      direction: layout?.direction ?? TreeLayoutSchema.shape.direction.parse(undefined),
      levelGap: layout?.levelGap ?? TreeLayoutSchema.shape.levelGap.parse(undefined),
      siblingGap: layout?.siblingGap ?? TreeLayoutSchema.shape.siblingGap.parse(undefined),
    },
    scope,
    label,
  };
};
