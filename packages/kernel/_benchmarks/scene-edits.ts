import { expect } from 'vitest';

import type { IRNode, IRPath, IRScene } from '../core/src';
import type { CompileResult, WeaveBatch } from '../reconciler/src';
import type { SceneCase } from './scenes';

/** 编辑只落在有对应语义的配方上；插入与删除是两个独立的测量行 */
export const sceneEdits = [
  { id: 'equal-node', label: '提交等值新节点', recipe: 'node' },
  { id: 'recolor-node', label: '节点改色', recipe: 'node' },
  { id: 'move-path-end', label: '移动路径终点', recipe: 'path' },
  { id: 'move-connected-node', label: '移动被连线引用的节点', recipe: 'sparse' },
  { id: 'insert-node-edge', label: '插入节点和引用边', recipe: 'sparse' },
  { id: 'remove-node-edge', label: '删除引用边和节点', recipe: 'sparse' },
] as const;

type EditId = (typeof sceneEdits)[number]['id'];

/** A/B 是完整声明；batch 是作用于同一已挂载图的一次公开操作 */
export interface SceneEdit {
  a: IRScene;
  b: IRScene;
  batch: (scopeId: string, toB: boolean) => WeaveBatch;
  verify: (result: CompileResult, toB: boolean, initial: CompileResult) => void;
}

const byId = (result: CompileResult, id: string) => result.scene.primitives.find(primitive => primitive.id === id);

/** 各档都只移动相同的小距离，不因图变大而把局部编辑变成跨图搬移 */
const shifted = ([x, y]: readonly [number, number]): [number, number] => [x + 3, y + 5];

/** 新边引用已有节点和新节点；删除先删边，永远从有这条边的 B 态开始 */
const topologyEdit = (a: IRScene, count: number): SceneEdit => {
  const node: IRNode = {
    type: 'node',
    id: 'inserted-node',
    shape: 'rectangle',
    position: [10, 12],
    layout: { minimumSize: { width: 10, height: 8 }, padding: 0 },
  };
  const edge: IRPath = {
    type: 'path',
    id: 'inserted-edge',
    children: [
      { type: 'step', kind: 'move', to: { id: 'node-' + (count - 1) } },
      { type: 'step', kind: 'line', to: { id: 'inserted-node' } },
    ],
  };
  const index = a.children.length;
  return {
    a,
    b: { ...a, children: [...a.children, node, edge] },
    batch: (scopeId, toB) => ({
      patched: toB
        ? [{ kind: 'insert', parentId: scopeId, index, elements: [node, edge] }]
        : [
            { kind: 'remove', target: { kind: 'id', scopeId, id: 'inserted-edge' } },
            { kind: 'remove', target: { kind: 'id', scopeId, id: 'inserted-node' } },
          ],
    }),
    verify: (result, toB) => {
      expect(result.scene.primitives).toHaveLength(index + (toB ? 2 : 0));
      if (toB) {
        expect(byId(result, 'inserted-node')).toMatchObject({ type: 'rect' });
        expect(byId(result, 'inserted-edge')).toMatchObject({
          type: 'path',
          commands: [{ kind: 'move' }, { kind: 'line' }],
        });
      } else {
        expect(byId(result, 'inserted-node')).toBeUndefined();
        expect(byId(result, 'inserted-edge')).toBeUndefined();
      }
    },
  };
};

/** 修改一个命名叶子，保留其它作者元素的引用；移动连接节点时同时检查边的几何 */
export const createSceneEdit = (spec: SceneCase, edit: EditId): SceneEdit => {
  const { ir: a, verify } = spec.create();
  if (edit === 'insert-node-edge' || edit === 'remove-node-edge') return topologyEdit(a, spec.count);

  const middleEdge = Math.floor(spec.paths / 2);
  const index = edit === 'move-connected-node' ? middleEdge * 10 : Math.floor(spec.count / 2);
  const source = a.children[index];
  if ('namespace' in source || (source.type !== 'node' && source.type !== 'path') || !source.id)
    throw new Error('共享编辑的目标必须是命名 Node 或 Path');
  const id = source.id;
  let changed: IRNode | IRPath;
  let endpoint: [number, number] | undefined;
  if (edit === 'move-path-end') {
    if (source.type !== 'path' || !source.children) throw new Error('缺少两步直线');
    const line = source.children[1];
    if (line.kind !== 'line' || !Array.isArray(line.to)) throw new Error('缺少绝对坐标终点');
    endpoint = shifted(line.to);
    changed = { ...source, children: [source.children[0], { ...line, to: endpoint }] };
  } else {
    if (source.type !== 'node') throw new Error('缺少目标节点');
    if (edit === 'equal-node') changed = structuredClone(source);
    else if (edit === 'recolor-node') changed = { ...source, style: { ...source.style, fill: '#ef4444' } };
    else {
      if (!Array.isArray(source.position)) throw new Error('缺少绝对坐标节点');
      changed = { ...source, position: shifted(source.position) };
    }
  }
  const children = a.children.slice();
  children[index] = changed;
  return {
    a,
    b: { ...a, children },
    batch: (scopeId, toB) => ({
      patched: [
        {
          kind: 'update',
          target: { kind: 'id', id, scopeId },
          // 等值提交每次都是新对象，不因保留旧输入而退化为同引用命中
          input: edit === 'equal-node' ? structuredClone(source) : toB ? changed : source,
        },
      ],
    }),
    verify: (result, toB, initial) => {
      verify(result);
      const target = byId(result, id);
      const original = byId(initial, id);
      expect(target).toBeDefined();
      if (!toB || edit === 'equal-node') expect(target).toEqual(original);
      else if (edit === 'recolor-node') expect(target).toMatchObject({ type: 'rect', fill: '#ef4444' });
      else if (edit === 'move-path-end')
        expect(target).toMatchObject({ commands: [{ kind: 'move' }, { kind: 'line', to: endpoint }] });
      else {
        if (original?.type !== 'rect') throw new Error('缺少节点的原矩形');
        const [x, y] = shifted([original.x, original.y]);
        expect(target).toMatchObject({ type: 'rect', x, y });
      }
      if (edit === 'move-connected-node') {
        const edgeId = 'edge-' + middleEdge;
        const edge = byId(result, edgeId);
        const oldEdge = byId(initial, edgeId);
        if (edge?.type !== 'path' || oldEdge?.type !== 'path') throw new Error('未找到引用目标节点的边');
        if (toB) expect(edge.commands).not.toEqual(oldEdge.commands);
        else expect(edge.commands).toEqual(oldEdge.commands);
      }
    },
  };
};
