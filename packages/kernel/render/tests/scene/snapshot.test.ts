import type { ScenePrimitive, IRScene } from '@retikz/core';
import type { SceneIdentity } from '@retikz/reconciler';
import { resolveSceneTopology, SceneReconciler } from '@retikz/reconciler';
import { expect, it } from 'vitest';

const identityKey = (identity: SceneIdentity): string => JSON.stringify(identity.path);

const primitivePaths = (
  primitives: ReadonlyArray<ScenePrimitive>,
  prefix: ReadonlyArray<string | number> = ['primitives'],
): Array<ReadonlyArray<string | number>> => {
  const paths: Array<ReadonlyArray<string | number>> = [];
  primitives.forEach((primitive, index) => {
    const path = [...prefix, index];
    paths.push(path);
    if (primitive.type === 'group') paths.push(...primitivePaths(primitive.children, [...path, 'children']));
  });

  return paths;
};

it('为 topology 建立 primitive 双射、真实 semantic owner 与稳定 emission identity', () => {
  const ir: IRScene = {
    version: 1,
    type: 'scene',
    children: [
      { type: 'node', id: 'node-a', position: [0, 0], text: 'A' },
      {
        type: 'scope',
        id: 'scope-a',
        children: [{ type: 'node', id: 'node-b', position: [80, 0], text: 'B' }],
      },
      {
        type: 'path',
        id: 'path-a',
        children: [
          { type: 'step', kind: 'move', to: [0, 0] },
          { type: 'step', kind: 'line', to: [80, 0] },
        ],
      },
    ],
  };
  const session = new SceneReconciler({ onWarn: () => {} }, { captureProvenance: true });

  const { compilation, revision } = session.mount(ir);
  const { topology, root } = resolveSceneTopology(compilation.provenance!, revision);
  const topologyIdentityKeys = topology.map(node => identityKey(node.identity));
  const topologyByPath = new Map(topology.map(node => [node.primitivePath.join('.'), node]));
  const topologyPaths = topology.map(node => node.primitivePath.join('.')).sort();
  const expectedPaths = primitivePaths(compilation.result.scene.primitives)
    .map(path => path.join('.'))
    .sort();
  const semanticOwnerPaths = new Set(topology.map(node => node.semanticOwner.path.join('/')));

  expect(new Set(topologyIdentityKeys).size).toBe(topologyIdentityKeys.length);
  expect(topologyPaths).toEqual(expectedPaths);
  expect(semanticOwnerPaths).toContain('root/node/node-a');
  expect(semanticOwnerPaths).toContain('root/scope/scope-a');
  expect(semanticOwnerPaths).toContain('root/scope/scope-a/node/node-b');
  expect(semanticOwnerPaths).toContain('root/path/path-a');

  for (const node of topology) {
    expect(node.identity.path.slice(0, node.semanticOwner.path.length)).toEqual(node.semanticOwner.path);
    expect(node.identity.path[node.semanticOwner.path.length]).toBe('emission');

    const parentPath = node.primitivePath.slice(0, -2).join('.');
    const parentNode = topologyByPath.get(parentPath);
    let expectedParent = root;
    if (node.primitivePath.length > 2 && parentNode === undefined) {
      throw new Error(`missing topology parent at ${parentPath}`);
    }

    if (node.primitivePath.length > 2 && parentNode !== undefined) expectedParent = parentNode.identity;

    expect(node.parent).toEqual(expectedParent);
  }
});
