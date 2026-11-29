import type { ScenePrimitive, IRScene } from '@retikz/core';
import { resolveSceneTopology } from '@retikz/reconciler';
import type { SceneOccurrence } from '@retikz/reconciler';
import { describe, expect, it } from 'vitest';

import { RetikzRenderErrorCode } from '../../src/runtime';
import { runtimeStructuralEquals } from '../../src/runtime/shared';
import { assertScenePatch, assertSceneRuntimeSnapshot } from '../../src/runtime/validator';
import type { ScenePatch, SceneRuntimeSnapshot } from '../../src/scene';
import { createSceneIdentity } from '../../src/scene';
import { compileTestSnapshot } from '../helpers/compilation';

const source = (fill: string): IRScene => ({
  version: 1,
  type: 'scene',
  children: [
    {
      type: 'node',
      id: 'a',
      position: [0, 0],
      text: 'A',
      style: { fill },
    },
    {
      type: 'node',
      id: 'b',
      position: [80, 0],
      text: 'B',
      style: { fill: '#3b82f6' },
    },
  ],
});

const createIncrementalPair = () => {
  const snapshots = ['#ef4444', '#22c55e'].map((fill, revision) => {
    const compiled = compileTestSnapshot(source(fill), {}, { captureProvenance: true });
    return { scene: compiled.result.scene, revision, ...resolveSceneTopology(compiled.provenance!, revision) };
  });
  const [current, next] = snapshots;
  const patch: ScenePatch = {
    baseRevision: current.revision,
    nextRevision: next.revision,
    operations: [{ kind: 'replaceScene', snapshot: next }],
  };
  return { current, next, patch };
};

const createRectSnapshot = (revision: number, identifiers: ReadonlyArray<string>): SceneRuntimeSnapshot => {
  const root = createSceneIdentity(['root']);
  return {
    revision,
    root,
    scene: {
      layout: { x: 0, y: 0, width: 100, height: 100 },
      resources: { paints: [], clips: [] },
      animations: [],
      primitives: identifiers.map(identifier => ({
        type: 'rect',
        x: (identifier.charCodeAt(0) - 'a'.charCodeAt(0)) * 10,
        y: 0,
        width: 8,
        height: 8,
        fill: identifier,
      })),
    },
    topology: identifiers.map((identifier, index) => {
      const identity = createSceneIdentity(['entity', identifier]);
      return {
        identity,
        semanticOwner: identity,
        parent: root,
        primitivePath: ['primitives', index],
        publicId: identifier,
      };
    }),
  };
};

describe('Scene 补丁验证器', () => {
  it('要求完整 Scene 属性路径，拒绝数字链、字符串下标与错误根属性', () => {
    const snapshot = createRectSnapshot(0, ['a']);
    expect(() => assertSceneRuntimeSnapshot(snapshot)).not.toThrow();
    for (const primitivePath of [[0], ['primitives', '0'], ['children', 0], ['primitives', 0, 'children', 0]]) {
      expect(() =>
        assertSceneRuntimeSnapshot({
          ...snapshot,
          topology: [{ ...snapshot.topology[0], primitivePath }],
        }),
      ).toThrow();
    }
  });

  it('接受 canonical clip path，并在 full snapshot 拒绝旧 shape 与 malformed path', () => {
    const valid = createRectSnapshot(0, ['a']);
    const canonical: SceneRuntimeSnapshot = {
      ...valid,
      scene: {
        ...valid.scene,
        resources: {
          paints: [],
          clips: [
            {
              kind: 'clip',
              id: 'clip-1',
              path: {
                commands: [
                  { kind: 'move', to: [0, 0] },
                  { kind: 'line', to: [10, 10] },
                ],
                fillRule: 'nonzero',
              },
            },
          ],
        },
      },
    };

    expect(() => assertSceneRuntimeSnapshot(canonical)).not.toThrow();

    for (const resource of [
      { kind: 'clip', id: 'clip-1', shape: { kind: 'rect', x: 0, y: 0, width: 10, height: 10 } },
      {
        kind: 'clip',
        id: 'clip-1',
        path: { commands: [{ kind: 'line', to: [10, 10] }], fillRule: 'nonzero' },
      },
    ]) {
      const invalid = {
        ...valid,
        scene: { ...valid.scene, resources: [resource] },
      } as unknown as SceneRuntimeSnapshot;

      expect(() => assertSceneRuntimeSnapshot(invalid)).toThrowError(
        expect.objectContaining({ code: RetikzRenderErrorCode.SceneTopologyInvalid }),
      );
    }
  });

  it('在 setResources 与 replaceScene 边界拒绝旧 clip shape', () => {
    const current = createRectSnapshot(0, ['a']);
    const next = createRectSnapshot(1, ['a']);
    const oldResources = [{ kind: 'clip', id: 'clip-1', shape: { kind: 'rect', x: 0, y: 0, width: 10, height: 10 } }];

    expect(() =>
      assertScenePatch(
        current,
        {
          baseRevision: current.revision,
          nextRevision: next.revision,
          operations: [{ kind: 'setResources', resources: oldResources }],
        } as unknown as ScenePatch,
        next,
      ),
    ).toThrowError(expect.objectContaining({ code: RetikzRenderErrorCode.RuntimeScenePatchInvalid }));

    const invalidReplacement = {
      ...next,
      scene: { ...next.scene, resources: oldResources },
    } as unknown as SceneRuntimeSnapshot;

    expect(() =>
      assertScenePatch(
        current,
        {
          baseRevision: current.revision,
          nextRevision: next.revision,
          operations: [{ kind: 'replaceScene', snapshot: invalidReplacement }],
        },
        invalidReplacement,
      ),
    ).toThrowError(expect.objectContaining({ code: RetikzRenderErrorCode.SceneTopologyInvalid }));
  });

  it('接受 Core canonical incremental Patch 与 config-only empty Patch', () => {
    const { current, next, patch } = createIncrementalPair();

    expect(() => assertSceneRuntimeSnapshot(current)).not.toThrow();
    expect(() => assertScenePatch(current, patch, next)).not.toThrow();

    const configOnly: SceneRuntimeSnapshot = Object.freeze({
      revision: current.revision + 1,
      scene: current.scene,
      root: current.root,
      topology: current.topology,
    });

    expect(() =>
      assertScenePatch(
        current,
        Object.freeze({
          baseRevision: current.revision,
          nextRevision: configOnly.revision,
          operations: Object.freeze([]),
        }),
        configOnly,
      ),
    ).not.toThrow();
  });

  it('接受分类资源替换，并允许同一事务清空绘制和裁剪集合', () => {
    const { current } = createIncrementalPair();
    const resources: SceneRuntimeSnapshot['scene']['resources'] = {
      paints: [{ kind: 'paint', id: 'paint-image', spec: { kind: 'image', href: 'tile.png' } }],
      clips: [
        {
          kind: 'clip',
          id: 'clip-window',
          path: {
            fillRule: 'nonzero',
            commands: [
              { kind: 'move', to: [0, 0] },
              { kind: 'line', to: [20, 0] },
              { kind: 'line', to: [20, 20] },
              { kind: 'close' },
            ],
          },
        },
      ],
    };
    const populated: SceneRuntimeSnapshot = {
      ...current,
      revision: current.revision + 1,
      scene: { ...current.scene, resources },
    };
    expect(() =>
      assertScenePatch(
        current,
        {
          baseRevision: current.revision,
          nextRevision: populated.revision,
          operations: [{ kind: 'setResources', resources }],
        },
        populated,
      ),
    ).not.toThrow();

    const empty = { paints: [], clips: [] };
    const cleared: SceneRuntimeSnapshot = {
      ...populated,
      revision: populated.revision + 1,
      scene: { ...populated.scene, resources: empty },
    };
    expect(() =>
      assertScenePatch(
        populated,
        {
          baseRevision: populated.revision,
          nextRevision: cleared.revision,
          operations: [{ kind: 'setResources', resources: empty }],
        },
        cleared,
      ),
    ).not.toThrow();
  });

  it('拒绝 topology duplicate identity 与 primitive 双射缺口', () => {
    const { current } = createIncrementalPair();
    const invalid = {
      ...current,
      topology: [current.topology[0], { ...current.topology[1], identity: current.topology[0].identity }],
    } as SceneRuntimeSnapshot;

    expect(() => assertSceneRuntimeSnapshot(invalid)).toThrowError(
      expect.objectContaining({ code: RetikzRenderErrorCode.SceneTopologyInvalid }),
    );
  });

  it('拒绝 revision gap、未知 operation 与非独占 replace', () => {
    const { current, next, patch } = createIncrementalPair();

    expect(() => assertScenePatch(current, { ...patch, nextRevision: next.revision + 1 }, next)).toThrowError(
      expect.objectContaining({ code: RetikzRenderErrorCode.RuntimeScenePatchRevisionMismatch }),
    );

    expect(() =>
      assertScenePatch(current, { ...patch, operations: [{ kind: 'unknown' }] } as unknown as ScenePatch, next),
    ).toThrowError(expect.objectContaining({ code: RetikzRenderErrorCode.RuntimeScenePatchInvalid }));

    expect(() =>
      assertScenePatch(
        current,
        {
          ...patch,
          operations: [
            { kind: 'replaceScene', snapshot: next },
            { kind: 'setLayout', layout: next.scene.layout },
          ],
        },
        next,
      ),
    ).toThrowError(expect.objectContaining({ code: RetikzRenderErrorCode.RuntimeScenePatchInvalid }));
  });

  it('拒绝 operation 固定顺序错误与 Patch/next coherence 漏项', () => {
    const { current, next, patch } = createIncrementalPair();

    expect(() =>
      assertScenePatch(
        current,
        {
          baseRevision: current.revision,
          nextRevision: next.revision,
          operations: [
            { kind: 'setLayout', layout: next.scene.layout },
            { kind: 'setResources', resources: next.scene.resources },
          ],
        },
        next,
      ),
    ).toThrowError(expect.objectContaining({ code: RetikzRenderErrorCode.RuntimeScenePatchInvalid }));

    const mismatchingNext: SceneRuntimeSnapshot = {
      ...next,
      scene: {
        ...next.scene,
        layout: { ...next.scene.layout, width: next.scene.layout.width + 10 },
      },
    };

    expect(() => assertScenePatch(current, patch, mismatchingNext)).toThrowError(
      expect.objectContaining({ code: RetikzRenderErrorCode.RuntimeScenePatchSnapshotMismatch }),
    );
  });

  it('重放 canonical insert/move/remove，并保持 before 与 next sibling 一致', () => {
    const initial = createRectSnapshot(0, ['a']);
    const inserted = createRectSnapshot(1, ['a', 'b']);
    const insertedIdentity = inserted.topology[1].identity;
    const insertPatch: ScenePatch = {
      baseRevision: initial.revision,
      nextRevision: inserted.revision,
      operations: [
        {
          kind: 'insert',
          parent: inserted.root,
          subtree: {
            root: insertedIdentity,
            primitive: inserted.scene.primitives[1],
            topology: [
              {
                identity: insertedIdentity,
                semanticOwner: insertedIdentity,
                primitivePath: [],
                publicId: 'b',
              },
            ],
          },
        },
      ],
    };

    expect(() => assertScenePatch(initial, insertPatch, inserted)).not.toThrow();

    const moved = createRectSnapshot(2, ['b', 'a']);
    const movePatch: ScenePatch = {
      baseRevision: inserted.revision,
      nextRevision: moved.revision,
      operations: [
        {
          kind: 'move',
          identity: insertedIdentity,
          parent: moved.root,
          before: moved.topology[1].identity,
        },
      ],
    };

    expect(() => assertScenePatch(inserted, movePatch, moved)).not.toThrow();

    const removed = createRectSnapshot(3, ['b']);
    const removePatch: ScenePatch = {
      baseRevision: moved.revision,
      nextRevision: removed.revision,
      operations: [{ kind: 'remove', identity: moved.topology[1].identity }],
    };

    expect(() => assertScenePatch(moved, removePatch, removed)).not.toThrow();
  });

  it('malformed、sparse 与空 path 动态输入只抛具名 Render error', () => {
    const valid = createRectSnapshot(0, ['a']);
    const invalidRoot = {
      ...createRectSnapshot(0, []),
      root: { path: [] },
    } as unknown as SceneRuntimeSnapshot;
    const sparseTopology = Array<SceneOccurrence>(1);
    const invalidTopology = { ...valid, topology: sparseTopology } as SceneRuntimeSnapshot;
    const nullTopology = { ...valid, topology: [null] } as unknown as SceneRuntimeSnapshot;
    const malformedGroup = {
      ...valid,
      scene: { ...valid.scene, primitives: [{ type: 'group', children: undefined }] },
    } as unknown as SceneRuntimeSnapshot;
    const sparsePrimitives = Array<ScenePrimitive>(1);
    const sparsePrimitiveSnapshot = {
      ...valid,
      scene: { ...valid.scene, primitives: sparsePrimitives },
    } as SceneRuntimeSnapshot;
    const sparseChildren = Array<ScenePrimitive>(1);
    const sparseGroupSnapshot = {
      ...valid,
      scene: { ...valid.scene, primitives: [{ type: 'group', children: sparseChildren }] },
    } as unknown as SceneRuntimeSnapshot;

    for (const snapshot of [
      invalidRoot,
      invalidTopology,
      nullTopology,
      malformedGroup,
      sparsePrimitiveSnapshot,
      sparseGroupSnapshot,
    ]) {
      expect(() => assertSceneRuntimeSnapshot(snapshot)).toThrowError(
        expect.objectContaining({ code: RetikzRenderErrorCode.SceneTopologyInvalid }),
      );
    }

    expect(() => assertScenePatch(valid, null as unknown as ScenePatch, valid)).toThrowError(
      expect.objectContaining({ code: RetikzRenderErrorCode.RuntimeScenePatchInvalid }),
    );

    const next = { ...valid, revision: 1 as SceneRuntimeSnapshot['revision'] };
    const sparseResources = {
      paints: Array<SceneRuntimeSnapshot['scene']['resources']['paints'][number]>(1),
      clips: [],
    };

    expect(() =>
      assertScenePatch(
        valid,
        {
          baseRevision: valid.revision,
          nextRevision: next.revision,
          operations: [{ kind: 'setResources', resources: sparseResources }],
        },
        next,
      ),
    ).toThrowError(expect.objectContaining({ code: RetikzRenderErrorCode.RuntimeScenePatchInvalid }));
    expect(runtimeStructuralEquals(Array(1), [undefined])).toBe(false);
  });

  it('区分拼接后相同的路径，拒绝逐段相同的图元身份', () => {
    const snapshot = createRectSnapshot(0, ['a', 'b']);
    const withPaths = (paths: ReadonlyArray<ReadonlyArray<string>>): SceneRuntimeSnapshot => ({
      ...snapshot,
      topology: snapshot.topology.map((node, index) => ({ ...node, identity: { path: paths[index] } })),
    });

    expect(() =>
      assertSceneRuntimeSnapshot(
        withPaths([
          ['a/b', 'c'],
          ['a', 'b/c'],
        ]),
      ),
    ).not.toThrow();
    expect(() =>
      assertSceneRuntimeSnapshot(
        withPaths([
          ['a/b', 'c'],
          ['a/b', 'c'],
        ]),
      ),
    ).toThrowError(expect.objectContaining({ code: RetikzRenderErrorCode.SceneTopologyInvalid }));
  });

  it('identity 的 toJSON 与额外 own property 不参与 Runtime identity 语义', () => {
    const snapshot = createRectSnapshot(0, ['a', 'b']);
    const decorate = (identity: SceneRuntimeSnapshot['root']) => ({
      path: [...identity.path],
      extra: 'ignored',
      toJSON: () => ({ collision: true }),
    });
    const decorated = {
      ...snapshot,
      topology: snapshot.topology.map(node => {
        const identity = decorate(node.identity);
        return { ...node, identity, semanticOwner: identity };
      }),
    } as SceneRuntimeSnapshot;

    expect(() => assertSceneRuntimeSnapshot(decorated)).not.toThrow();
  });

  it('以单次 identity index 重放多个独立 update operation', () => {
    const current = createRectSnapshot(0, ['a', 'b', 'c']);
    const baseNext = createRectSnapshot(1, ['a', 'b', 'c']);
    const next = {
      ...baseNext,
      scene: {
        ...baseNext.scene,
        primitives: baseNext.scene.primitives.map((primitive, index) => ({
          ...primitive,
          fill: `next-${index}`,
        })),
      },
    } as SceneRuntimeSnapshot;
    const patch: ScenePatch = {
      baseRevision: current.revision,
      nextRevision: next.revision,
      operations: next.topology.map((node, index) => ({
        kind: 'update' as const,
        subtree: {
          root: node.identity,
          primitive: next.scene.primitives[index],
          topology: [
            {
              identity: node.identity,
              semanticOwner: node.semanticOwner,
              primitivePath: [],
              ...(node.publicId === undefined ? {} : { publicId: node.publicId }),
            },
          ],
        },
      })),
    };

    expect(() => assertScenePatch(current, patch, next)).not.toThrow();
  });
});
