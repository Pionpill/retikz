import { describe, expect, it } from 'vitest';

import {
  mergeNodeStyle,
  mergePathStyle,
  resolveDashPattern,
  resolveDropShadow,
  resolveScopeDefaults,
} from '../../src/resolve/style';
import { SHADOW_PRESETS } from '../../src/resolve/style';
import type { IRPathBase, IRScopeDefaults } from '../../src/schemas';
import { NodeSchema, PathLabelSchema, PathSchema } from '../../src/schemas';

const pathOf = (properties: Partial<IRPathBase> = {}): IRPathBase =>
  PathSchema.parse({
    type: 'path',
    children: [
      { type: 'step', kind: 'move', to: [0, 0] },
      { type: 'step', kind: 'line', to: [20, 0] },
    ],
    ...properties,
  });

describe('Scope 有效默认值', () => {
  it('按层合并共同样式与通道样式，实例主色在继承完成后展开', () => {
    const parent = resolveScopeDefaults({
      style: { color: 'red' },
      node: { style: { stroke: 'blue', opacity: 0.8 } },
      path: { style: { stroke: 'blue' } },
    });
    const child = resolveScopeDefaults(
      {
        style: { stroke: 'green', opacity: 0 },
        node: { style: { stroke: undefined } },
      },
      parent,
    );
    const node = mergeNodeStyle({ type: 'node', position: [0, 0], style: { color: 'gold' } }, child);
    expect(node.style).toMatchObject({ stroke: 'green', opacity: { overall: 0 }, fill: 'gold', textColor: 'gold' });
    expect(mergePathStyle(pathOf(), child).style?.stroke).toBe('green');
    expect(mergeNodeStyle({ type: 'node', position: [0, 0] }, parent).style).toMatchObject({
      stroke: 'blue',
      opacity: { overall: 0.8 },
      fill: 'red',
    });
  });

  it('子层 reset 和元素箭头主色不污染兄弟使用的配置', () => {
    const parent = resolveScopeDefaults({
      style: { color: 'red' },
      node: { style: { fill: 'blue' }, label: { textColor: 'orange' } },
      path: { label: { textColor: 'orange' }, arrow: { color: 'purple', end: { color: 'green', scale: 2 } } },
    });
    const child = resolveScopeDefaults({ reset: ['node', 'path'], path: { arrow: {} } }, parent);
    expect(mergeNodeStyle({ type: 'node', position: [0, 0] }, child).style).toEqual({});
    expect(child.node?.label).toBeUndefined();
    expect(child.path?.label).toEqual({});
    expect(child.path?.arrow).toEqual({});
    const arrow = { end: {} };
    expect(mergePathStyle(pathOf({ style: { color: 'gold' }, arrow }), parent).arrow?.end).toMatchObject({
      color: 'gold',
      scale: 2,
    });
    expect(mergePathStyle(pathOf({ arrow }), parent).arrow?.end).toMatchObject({ color: 'red', scale: 2 });
    expect(parent.path?.arrow).toEqual({ color: 'purple', end: { color: 'green', scale: 2 } });
    expect(mergeNodeStyle({ type: 'node', position: [0, 0] }, parent).style?.fill).toBe('blue');
  });

  it.each<{ reset: IRScopeDefaults['reset']; keepNode: boolean; keepPath: boolean }>([
    { reset: ['node'], keepNode: false, keepPath: true },
    { reset: ['path'], keepNode: true, keepPath: false },
    { reset: true, keepNode: false, keepPath: false },
    { reset: [], keepNode: true, keepPath: true },
    { reset: false, keepNode: true, keepPath: true },
    { reset: undefined, keepNode: true, keepPath: true },
  ])('按 reset=$reset 决定节点和路径是否继承父级默认值', ({ reset, keepNode, keepPath }) => {
    const parent = resolveScopeDefaults({ style: { color: 'red' } });
    const child = resolveScopeDefaults({ reset }, parent);

    expect(child.node).toEqual(keepNode ? parent.node : undefined);
    expect(child.path).toEqual(keepPath ? parent.path : undefined);
  });

  it('将范围主颜色传播到节点和路径通道', () => {
    const frame = resolveScopeDefaults({ style: { color: 'red' } });
    const node = NodeSchema.parse({ type: 'node', position: [0, 0] });

    expect(mergeNodeStyle(node, frame)).toMatchObject({
      style: { fill: 'red', stroke: 'red', textColor: 'red' },
    });
    expect(mergePathStyle(pathOf(), frame)).toMatchObject({
      style: { color: 'red' },
    });
  });

  it('按每个字段优先级应用标签字体字段', () => {
    const frame = resolveScopeDefaults({
      node: { label: { font: { family: 'default', size: 20, weight: 'bold' } } },
      path: { label: { font: { family: 'default', size: 20, weight: 'bold' } } },
    });
    const label = PathLabelSchema.parse({ text: 'x', font: { family: 'label', size: 10 } });
    const resolved = mergePathStyle(pathOf({ label }), frame);

    expect(resolved.label).toMatchObject({
      font: { family: 'label', size: 10, weight: 'bold' },
    });
  });

  it('在共享默认值后应用箭头开始和结束覆盖', () => {
    const frame = resolveScopeDefaults({
      path: {
        arrow: {
          shape: 'stealth',
          scale: 2,
          start: { shape: 'triangle' },
          end: { shape: 'circle' },
        },
      },
    });
    const resolved = mergePathStyle(
      pathOf({
        arrow: { start: {}, end: { scale: 3 } },
      }),
      frame,
    );

    expect(resolved.arrow?.start).toMatchObject({ shape: 'triangle', scale: 2 });
    expect(resolved.arrow?.end).toMatchObject({ shape: 'circle', scale: 3 });
  });
});

describe('resolveDashPattern', () => {
  it('在虚线和点线预设之前使用显式虚线图案', () => {
    expect(resolveDashPattern([0, 2], true, true)).toEqual([0, 2]);
  });

  it('在点之前使用破折号，并保留显式的错误选择器', () => {
    expect(resolveDashPattern(undefined, true, true)).toEqual([4, 2]);
    expect(resolveDashPattern(undefined, false, true)).toEqual([1, 2]);
    expect(resolveDashPattern(undefined, false, false)).toBeUndefined();
  });
});

describe('resolveDropShadow', () => {
  it('将预设字符串和预设对象扩展为相同的规范阴影', () => {
    expect(resolveDropShadow('md')).toEqual(SHADOW_PRESETS.md);
    expect(resolveDropShadow({ preset: 'md' })).toEqual(SHADOW_PRESETS.md);
  });

  it('在预设后应用显式字段，同时保留虚假值', () => {
    expect(resolveDropShadow({ preset: 'sm', offsetY: 0, blur: 0, opacity: 0 })).toEqual({
      offsetX: SHADOW_PRESETS.sm!.offsetX,
      offsetY: 0,
      blur: 0,
      color: SHADOW_PRESETS.sm!.color,
      opacity: 0,
    });
  });

  it('为显式偏移提供默认颜色，并保持省略或不缺失', () => {
    expect(resolveDropShadow({ offsetX: 0, offsetY: 0 })).toEqual({
      offsetX: 0,
      offsetY: 0,
      color: 'rgba(0,0,0,0.5)',
    });
    expect(resolveDropShadow(undefined)).toBeUndefined();
    expect(resolveDropShadow('none')).toBeUndefined();
  });
});

describe('路径主色的延迟消费', () => {
  it.each([
    ['cascade-only', undefined, { style: { color: 'gold' } }, 'gold'],
    ['pathDefault-only', undefined, { path: { style: { color: 'purple' } } }, 'purple'],
    [
      'instance override',
      { color: 'teal' },
      { style: { color: 'gold' }, path: { style: { color: 'purple' } } },
      'teal',
    ],
  ])('保持 %s 颜色有效，直到所选路径消费它', (_, style, defaults, color) => {
    const resolved = mergePathStyle(
      { type: 'path', kind: 'custom', children: [], style },
      resolveScopeDefaults(defaults),
    );
    expect(resolved.style?.color).toBe(color);
    expect(resolved.style?.stroke).toBeUndefined();
  });
});
