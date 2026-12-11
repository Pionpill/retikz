import type { CompositeCoreProviderKey } from '@retikz/core';
import type { PropertyPath } from '@retikz/foundation';
import type { GraphType } from '@retikz/graph';
import { entityProviderKey, graphProviderKey, groupProviderKey, relationProviderKey } from '@retikz/graph';
import type { InputChild, InputEmbedContext } from '@retikz/vanilla';

import { RetikzGraphVanillaError, RetikzGraphVanillaErrorCode } from './errors';
import type { InputGraphChild, InputGraphMember } from './normalize';
import { createGraphNormalizers } from './normalize/graph/normalize';

const providerKeyByType: Readonly<Record<GraphType, CompositeCoreProviderKey>> = Object.freeze({
  graph: graphProviderKey,
  group: groupProviderKey,
  entity: entityProviderKey,
  relation: relationProviderKey,
});

/** 判断子节点是否为可直接按 Graph 语义归一化的内置输入 */
const isGraphSemanticInput = (child: InputGraphChild): child is InputGraphMember =>
  !('namespace' in child) && child.type in providerKeyByType;

/** 判断子节点是否应委托给外层 Vanilla 宿主进行归一化 */
const isGraphAuthoringChild = (child: InputGraphChild): child is InputChild => !isGraphSemanticInput(child);

const visitSemanticChildren = (
  child: InputGraphMember,
  visit: (nestedChild: InputGraphChild, path: PropertyPath) => void,
  path: PropertyPath,
): void => {
  switch (child.type) {
    case 'graph':
    case 'group':
      child.children?.forEach((nested, index) => visit(nested, [...path, 'children', index]));
      return;
    case 'entity':
    case 'relation':
      return;
  }
};

const providerKeyToken = (key: CompositeCoreProviderKey): string => `${key.namespace}.${key.type}`;

/**
 * 递归扫描 Graph 容器子节点，将非 Graph 语义的普通子元素交由外层 `normalizeScene` 归一化并重映射运行时绑定路径
 *
 * @param children 待处理的混合子节点列表
 * @param context 外层 `normalizeScene` 传入的嵌入归一化上下文
 * @param label 用于错误提示的宿主槽位名称
 * @param slotPath 将顶层子项索引映射为相对路径的回调，默认返回 `['children', index]`
 * @returns 组装好的 Graph 归一化器集合、嵌套提供者根键、外层归一化结果及重映射后的运行时输入绑定
 * @throws {RetikzGraphVanillaError} 存在普通子元素但缺少 `context.normalizeChildren` 时抛出 `GRAPH_VANILLA_NORMALIZE_SCENE_REQUIRED`
 */
export const normalizeGraphAuthoringChildren = (
  children: ReadonlyArray<InputGraphChild>,
  context: InputEmbedContext,
  label: string,
  slotPath: (index: number) => PropertyPath = index => ['children', index],
) => {
  const authoredChildren: Array<InputChild> = [];
  const providerRoots: Array<CompositeCoreProviderKey> = [];
  const providerTokens = new Set<string>();

  const paths: Array<PropertyPath> = [];
  const collect = (child: InputGraphChild, path: PropertyPath): void => {
    if (isGraphAuthoringChild(child)) {
      authoredChildren.push(child);
      paths.push(path);
      return;
    }

    const providerKey = providerKeyByType[child.type];
    const providerToken = providerKeyToken(providerKey);
    if (!providerTokens.has(providerToken)) {
      providerTokens.add(providerToken);
      providerRoots.push(providerKey);
    }

    visitSemanticChildren(child, collect, path);
  };

  children.forEach((child, index) => collect(child, slotPath(index)));

  if (authoredChildren.length > 0 && context.normalizeChildren === undefined) {
    throw new RetikzGraphVanillaError({
      code: RetikzGraphVanillaErrorCode.NormalizeSceneRequired,
      message: `${label} authoring requires a normalizeScene embed context.`,
      details: { label },
    });
  }

  const nested = authoredChildren.length === 0 ? undefined : context.normalizeChildren!(authoredChildren);
  let cursor = 0;
  const normalizers = createGraphNormalizers(() => nested!.children[cursor++]);
  const runtimeInputs = nested?.runtimeInputs?.map(binding => {
    const index = binding.path[0];
    if (typeof index !== 'number')
      throw new RetikzGraphVanillaError({
        code: RetikzGraphVanillaErrorCode.NormalizeSceneRequired,
        message: 'Expected a binding below an authored child.',
        details: { label },
      });
    return { input: binding.input, path: [...paths[index], ...binding.path.slice(1)] };
  });
  return { normalizers, providerRoots, nested, runtimeInputs };
};
