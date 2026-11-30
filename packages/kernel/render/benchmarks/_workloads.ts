import type { IRNode, IRPath, IRScene, IRScope } from '@retikz/core';

import { createCompileWorkload } from '../../reconciler/benchmarks/reconcile/_workload';

/** 每组只展开有独立消费意义的变化，不做全排列 */
export const families = {
  矩形: ['移动', '单项改色', '10%改色', '空提交'],
  混合形状: ['移动'],
  短文本: ['正文'],
  多行文本: ['正文'],
  '1标签': ['标签'],
  '8标签': ['标签', '移动'],
  直线: ['末端'],
  '8段折线': ['末端'],
  '128段折线': ['末端'],
  长路径: ['末端'],
  三次曲线: ['末端'],
  箭头标签标记: ['末端'],
  平铺组: ['移动'],
  嵌套组: ['组内插删'],
  变换组: ['父组平移'],
  共享渐变: ['资源变色'],
  独立渐变: ['单项改色'],
  末个渐变消费者: ['移除引用'],
  图案: ['移动'],
  裁剪: ['裁剪宽度'],
  混合流程图: ['移动', '10%改色', '组内插删'],
  动画: ['轨道', '无关图元'],
} as const;
export type Family = keyof typeof families;
export type Change = (typeof families)[Family][number];

const segments: Partial<Record<Family, number>> = {
  直线: 1,
  '8段折线': 8,
  '128段折线': 128,
  长路径: 1023,
  三次曲线: 1,
  箭头标签标记: 1,
};

const pathAt = (family: Family, steps: number, index: number, x: number, y: number, changed: boolean): IRPath => {
  const path: IRPath = {
    type: 'path',
    id: 'p' + index,
    style: { stroke: '#164274', strokeWidth: 1 },
    children: [{ type: 'step', kind: 'move', to: [x, y] }],
  };
  for (let j = 1; j <= steps; j++) {
    const to: [number, number] = [x + (14 * j) / steps, y + (j === steps ? (changed ? 7 : 0) : (j % 2) * 4)];
    path.children.push(
      family === '三次曲线'
        ? { type: 'step', kind: 'cubic', control1: [x + 2, y - 6], control2: [x + 9, y + 6], to }
        : { type: 'step', kind: 'line', to },
    );
  }
  if (family === '箭头标签标记') {
    path.arrow = { start: { shape: 'stealth' }, end: { shape: 'stealth' } };
    path.label = [{ text: 'L', position: 0.5 }];
    path.marks = [{ shape: 'plus', pos: 0.3, length: 2, width: 2 }];
  }
  return path;
};

/** 使用同一份两层流程图配方，保留真实的编译后连线几何 */
const flowScene = (count: number, change?: Change): IRScene => {
  const { ir } = createCompileWorkload(count);
  const scopes = ir.children;
  for (const [index, group] of scopes.entries()) {
    if (group.type !== 'scope') continue;
    const inner = (group as IRScope).children[0] as IRScope;
    const node = inner.children[2] as IRNode;
    if (change === '10%改色') node.style = { ...node.style, fill: '#d94418' };
    if (index !== Math.floor(scopes.length / 2)) continue;
    if (change === '移动') node.position = [420, 40];
    if (change === '组内插删')
      inner.children.splice(3, 0, { type: 'node', id: 'extra', position: [400, 75], text: 'NEW' });
  }
  return ir;
};

/** 生成给编译器的确定性 A/B 输入；编译不计入渲染 */
export const makeSceneInput = (family: Family, count: number, change?: Change): IRScene => {
  if (family === '混合流程图') return flowScene(count, change);
  const children: IRScene['children'] = [];
  const mid = Math.floor(count / 2);
  const steps = segments[family];
  for (let i = 0; i < count; i++) {
    const x = 12 + (i % 50) * 18,
      y = 12 + Math.floor(i / 50) * 18;
    const edited = i === mid && change !== undefined;
    if (steps) {
      children.push(pathAt(family, steps, i, x, y, edited));
      continue;
    }
    const node: IRNode = {
      type: 'node',
      id: 'n' + i,
      position: [x + (edited && change === '移动' ? 5 : 0), y],
      shape: family === '混合形状' ? ['rectangle', 'ellipse', 'diamond'][i % 3] : 'rectangle',
      layout: { width: 12, minimumSize: 12, padding: 0, margin: 0 },
      style: { fill: '#286893', font: { size: 7 } },
    };
    if (
      (change === '10%改色' && i % 10 === 0) ||
      (edited && change === '单项改色') ||
      (change === '无关图元' && i === mid + 1)
    )
      node.style = { ...node.style, fill: '#ed4619' };
    if (family === '短文本' || family === '多行文本') {
      node.text = edited ? 'XYZ' : family === '多行文本' ? 'one two three four' : 'Ab';
    }
    if (family === '1标签' || family === '8标签') {
      node.label = Array.from({ length: family === '1标签' ? 1 : 8 }, (_, j) => ({
        text: edited && change === '标签' && j === 0 ? 'Z' : 'L' + j,
        position: (['top', 'right', 'bottom', 'left'] as const)[j % 4],
        distance: 2 + Math.floor(j / 4) * 4,
      }));
    }
    if (family === '共享渐变' || family === '独立渐变' || (family === '末个渐变消费者' && i === mid && !edited)) {
      const color =
        change === '资源变色' || (edited && change === '单项改色')
          ? '#ef4121'
          : family === '独立渐变'
            ? '#' + (0x286800 + i).toString(16)
            : '#286893';
      node.style = {
        fill: {
          kind: 'linearGradient',
          angle: 45,
          stops: [
            { offset: 0, color },
            { offset: 1, color: '#f5df8a' },
          ],
        },
      };
    }
    if (family === '图案') node.style = { fill: { kind: 'pattern', shape: 'dots' } };
    if (family === '动画' && i !== mid + 1)
      node.animations = [
        {
          property: 'opacity',
          duration: 400,
          trigger: 'load',
          keyframes: [
            { at: 0, value: edited && change === '轨道' ? 0.8 : 0.2 },
            { at: 1, value: 1 },
          ],
        },
      ];
    children.push(node);
  }
  if (['平铺组', '嵌套组', '变换组', '裁剪'].includes(family)) {
    let group: IRScope = { type: 'scope', children };
    if (change === '组内插删') group.children.splice(mid, 0, { type: 'node', position: [17, 21], text: 'NEW' });
    if (family === '裁剪')
      group.clip = { kind: 'rect', params: { x: 0, y: 0, width: change ? 300 : 570, height: 500 } };
    if (family === '变换组') group.transforms = [{ kind: 'translate', x: change ? 10 : 2, y: 3 }];
    if (family === '变换组' || family === '嵌套组')
      for (let j = 0; j < 4; j++)
        group = { type: 'scope', transforms: [{ kind: 'translate', x: 1, y: 1 }], children: [group] };
    return { version: 1, type: 'scene', children: [{ type: 'node', id: 'origin', position: [-20, -20] }, group] };
  }
  return { version: 1, type: 'scene', children };
};
