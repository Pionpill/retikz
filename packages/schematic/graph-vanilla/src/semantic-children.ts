import type { CompositeCoreProviderKey } from '@retikz/core';
import type { PropertyPath } from '@retikz/foundation';
import type { GraphType } from '@retikz/graph';
import {
  blockHeaderProviderKey,
  blockProviderKey,
  blockRowProviderKey,
  blockSectionProviderKey,
  entityProviderKey,
  graphProviderKey,
  groupProviderKey,
  relationProviderKey,
} from '@retikz/graph';
import type { InputChild, InputEmbedContext } from '@retikz/vanilla';

import { RetikzGraphVanillaError, RetikzGraphVanillaErrorCode } from './errors';
import type { InputGraphChild, InputGraphMember } from './normalize';
import { createGraphNormalizers } from './normalize/graph/normalize';

const providerKeyByType: Readonly<Record<GraphType, CompositeCoreProviderKey>> = Object.freeze({
  graph: graphProviderKey,
  group: groupProviderKey,
  block: blockProviderKey,
  blockHeader: blockHeaderProviderKey,
  blockSection: blockSectionProviderKey,
  blockRow: blockRowProviderKey,
  entity: entityProviderKey,
  relation: relationProviderKey,
});

/** 判断 Vanilla child 是否为可直接归一化的 Graph-family semantic 输入 */
const isGraphSemanticInput = (child: InputGraphChild): child is InputGraphMember =>
  !('namespace' in child) && child.type in providerKeyByType;

/** 判断 Vanilla child 是否应交由 Core authoring normalizer 处理 */
const isGraphAuthoringChild = (child: InputGraphChild): child is InputChild => !isGraphSemanticInput(child);

const visitSemanticChildren = (
  child: InputGraphMember,
  visit: (nestedChild: InputGraphChild, path: PropertyPath) => void,
  path: PropertyPath,
): void => {
  switch (child.type) {
    case 'graph':
    case 'group':
    case 'block':
    case 'blockSection':
      child.children?.forEach((nested, index) => visit(nested, [...path, 'children', index]));
      return;
    case 'blockHeader':
      if (child.icon !== undefined) visit(child.icon, [...path, 'icon']);
      if (child.trail !== undefined) visit(child.trail, [...path, 'trail']);
      return;
    case 'blockRow':
      if ('children' in child) {
        child.children?.forEach((nested, index) => visit(nested, [...path, 'children', index]));
      }

      return;
    case 'entity':
    case 'relation':
      return;
  }
};

const providerKeyToken = (key: CompositeCoreProviderKey): string => `${key.namespace}.${key.type}`;

/** 递归归一化 Graph-family semantic 输入中的非 semantic authoring children */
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
