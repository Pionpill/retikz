import type { IRScene } from '@retikz/core';

import type { SceneCase } from '../../_benchmarks/scenes';
import { Scope } from '../src';
import { createSceneJsx } from './_scene-inputs';

export const elementEdits = {
  equal: '等值重建',
  recolor: '中间节点改色',
  many: '每十个节点改色一个',
  insert: '中间插入一个节点',
  remove: '中间删除一个节点',
  reorder: '相邻节点换序',
  nested: '两层 Scope 内单节点改色',
  'first-to-last': '首节点移到末尾',
  'last-to-first': '末节点移到开头',
} as const;

type Edit = keyof typeof elementEdits;

/** 两份独立构造的 JSX；不让等值重建退化为引用短路，身份只由稳定 key/id 提供。 */
export const createElementEdit = (spec: SceneCase, edit: Edit) => {
  const { ir: a } = spec.create();
  const { ir: b } = spec.create();
  const middle = Math.floor(spec.count / 2);
  const children = b.children;
  const recolor = (index: number) => {
    const child = children[index];
    if ('namespace' in child || child.type !== 'node') throw new Error('编辑目标必须是节点');
    children[index] = { ...child, style: { ...child.style, fill: '#ef4444' } };
  };
  switch (edit) {
    case 'recolor':
    case 'nested':
      recolor(middle);
      break;
    case 'many':
      for (let i = 0; i < spec.count; i += 10) recolor(i);
      break;
    case 'insert':
    case 'remove':
      children.splice(middle, 0, {
        type: 'node',
        id: 'added',
        shape: 'rectangle',
        position: [8, 8],
        layout: { minimumSize: { width: 10, height: 8 }, padding: 0 },
      });
      break;
    case 'reorder':
      [children[middle], children[middle + 1]] = [children[middle + 1], children[middle]];
      break;
    case 'first-to-last':
      children.push(children.shift()!);
      break;
    case 'last-to-first':
      children.unshift(children.pop()!);
      break;
    case 'equal':
      break;
  }
  const jsx = (ir: IRScene) => {
    const nodes = createSceneJsx(ir);
    return edit === 'nested' ? (
      <Scope id="outer">
        <Scope id="inner">{nodes}</Scope>
      </Scope>
    ) : (
      nodes
    );
  };
  const move = edit === 'first-to-last' || edit === 'last-to-first';
  return {
    from: jsx(edit === 'remove' ? b : a),
    to: jsx(edit === 'remove' ? a : b),
    directional: edit === 'insert' || edit === 'remove' || move,
    // 定向移动的补丁数是待观测工作量，最小编辑由功能用例单独守卫。
    patches: move
      ? undefined
      : edit === 'equal'
        ? 0
        : edit === 'many'
          ? Math.ceil(spec.count / 10)
          : edit === 'reorder'
            ? 2
            : 1,
  };
};
