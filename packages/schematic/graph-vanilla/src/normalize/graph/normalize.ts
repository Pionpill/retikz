import type { IRChild } from '@retikz/core';
import type { IRGraph, IRGraphEntity, IRGraphRelation, IRGroup } from '@retikz/graph';
import { createEntity, createGraph, createGroup, createRelation } from '@retikz/graph';
import type { InputChild } from '@retikz/vanilla';
import { normalizePath, normalizeScene } from '@retikz/vanilla';

import { RetikzGraphVanillaError, RetikzGraphVanillaErrorCode } from '../../errors';
import type {
  InputEntity,
  InputGraph,
  InputGraphChild,
  InputGroup,
  InputRelation,
  InputRelationEndpoint,
} from './types';

/** 将字符串简写或对象形式的端点统一转换为 `IRNodeTarget` */
const normalizeRelationEndpoint = (endpoint: InputRelationEndpoint) =>
  typeof endpoint === 'string' ? { id: endpoint } : endpoint;

/**
 * 将 Vanilla 实体输入归一化为 Graph 实体 IR
 *
 * @param input 带 `type: 'entity'` 标识的实体输入
 * @returns 对应的 `IRGraphEntity` 对象
 */
export const normalizeEntity = (input: InputEntity): IRGraphEntity => {
  const { type: _type, ...entity } = input;
  void _type;
  return createEntity(entity);
};

/**
 * 将 Vanilla 关系输入归一化为 Graph 关系 IR，自动展开端点字符串简写与 `way` 路径简写
 *
 * @param input 带 `type: 'relation'` 标识的关系输入
 * @returns 对应的 `IRGraphRelation` 对象
 * @throws {RetikzGraphVanillaError} `way` 展开后的路径步骤包含 `label` 时抛出 `GRAPH_VANILLA_RELATION_ROUTE_INVALID`
 */
export const normalizeRelation = (input: InputRelation): IRGraphRelation => {
  const { type: _type, way, source, target, ...relation } = input;
  void _type;
  const endpointRelation = {
    ...relation,
    source: normalizeRelationEndpoint(source),
    target: normalizeRelationEndpoint(target),
  };
  if (way === undefined) return createRelation(endpointRelation);

  const route = normalizePath({ type: 'path', way }).children;
  const index = route.findIndex(step => 'label' in step);
  if (index >= 0)
    throw new RetikzGraphVanillaError({
      code: RetikzGraphVanillaErrorCode.RelationRouteInvalid,
      message: `Relation route[${index}].label is not supported; declare labels on the Relation.`,
      details: { label: `route[${index}].label` },
    });
  return createRelation({ ...endpointRelation, route });
};

/**
 * 创建一组共享的 Graph 归一化函数，遇到非 Graph 语义子元素时委托给外部回调处理
 *
 * @param external 负责将非 Graph 子元素转换为 `IRChild` 的宿主归一化回调
 * @returns 包含 `normalizeGraphChild`、`normalizeGraph` 与 `normalizeGroup` 的函数集合
 */
export const createGraphNormalizers = (external: (child: InputChild) => IRChild) => {
  // 将单个 Graph 语义子元素或普通子元素归一化为 `IRChild`
  const normalizeGraphChild = (child: InputGraphChild) => {
    if ('namespace' in child) return external(child);

    switch (child.type) {
      case 'graph':
        return normalizeGraph(child);
      case 'group':
        return normalizeGroup(child);
      case 'entity':
        return normalizeEntity(child);
      case 'relation':
        return normalizeRelation(child);
      default:
        return external(child);
    }
  };

  // 将分组输入及其嵌套子元素归一化为 `IRGroup`
  const normalizeGroup = (input: InputGroup): IRGroup => {
    const { type: _type, children, ...group } = input;
    void _type;

    return createGroup({
      ...group,
      ...(children === undefined ? {} : { children: children.map(normalizeGraphChild) }),
    });
  };

  // 将图根输入及其嵌套子元素归一化为 `IRGraph`
  const normalizeGraph = (input: InputGraph): IRGraph => {
    const { type: _type, children, ...graph } = input;
    void _type;

    return createGraph({
      ...graph,
      ...(children === undefined ? {} : { children: children.map(normalizeGraphChild) }),
    });
  };

  return {
    normalizeGraphChild,
    normalizeGraph,
    normalizeGroup,
  };
};

/** 独立调用场景使用的归一化器，普通子元素通过 Kernel Vanilla 展开 */
const standalone = createGraphNormalizers(child => {
  if ('namespace' in child) return child;
  // 独立归一化复用 Core 子元素简写；含运行时输入或依赖贡献的嵌入节点须由外层 `normalizeScene` 处理
  const normalized = normalizeScene({ type: 'scene', children: [child] });
  if (normalized.authoringSites.some(site => site.authoring !== undefined) || normalized.contributions.length > 0) {
    throw new RetikzGraphVanillaError({
      code: RetikzGraphVanillaErrorCode.NormalizeSceneRequired,
      message: 'Graph child authoring requires an outer normalizeScene embed context.',
      details: { label: 'Graph child' },
    });
  }

  return normalized.ir.children[0];
});

/**
 * 将单个 Graph 混合子元素归一化为 `IRChild`
 *
 * @param child Graph 语义输入或 Core 子元素输入
 * @returns 归一化后的 `IRChild`
 * @throws {RetikzGraphVanillaError} 子元素包含需要外层场景上下文的嵌入贡献时抛出 `GRAPH_VANILLA_NORMALIZE_SCENE_REQUIRED`
 */
export const normalizeGraphChild = standalone.normalizeGraphChild;

/**
 * 将 Vanilla `InputGraph` 归一化为 Graph 根 IR
 *
 * @param input Graph 根节点输入
 * @returns 归一化后的 `IRGraph`
 * @throws {RetikzGraphVanillaError} 子元素包含需要外层场景上下文的嵌入贡献时抛出 `GRAPH_VANILLA_NORMALIZE_SCENE_REQUIRED`
 */
export const normalizeGraph = standalone.normalizeGraph;

/**
 * 将 Vanilla `InputGroup` 归一化为 Graph 分组 IR
 *
 * @param input Group 节点输入
 * @returns 归一化后的 `IRGroup`
 * @throws {RetikzGraphVanillaError} 子元素包含需要外层场景上下文的嵌入贡献时抛出 `GRAPH_VANILLA_NORMALIZE_SCENE_REQUIRED`
 */
export const normalizeGroup = standalone.normalizeGroup;
