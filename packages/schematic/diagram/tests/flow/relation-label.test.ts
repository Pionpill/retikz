import type { IRPathLabel, ScenePrimitive } from '@retikz/core';
import { resolveCoreProviderDependencies } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import { createFlowDiagramProviderContribution, FlowDiagramSchema, layeredFlowLayoutDefinition } from '../../src/flow';
import type { InputFlowLayoutComputation, FlowLayoutRoute } from '../../src/flow';
import { flowRouteLabelBounds } from '../../src/flow/providers';
import { compileTestResult } from '../helpers/compilation';

describe('Flow 关系路径标签', () => {
  it('将中断和间隙转发到实际立方行程', () => {
    const flatten = (items: ReadonlyArray<ScenePrimitive>): Array<ScenePrimitive> =>
      items.flatMap(item => (item.type === 'group' ? flatten(item.children) : [item]));

    const compile = (interrupt: boolean, gap: number) => {
      const source = FlowDiagramSchema.parse({
        namespace: 'diagram',
        type: 'flow',
        entities: [
          { id: 'a', text: 'A' },
          { id: 'b', text: 'B' },
        ],
        groups: [],
        layouts: [],
        children: ['a', 'b'],
        relations: [
          {
            source: 'a',
            target: 'b',
            routing: { kind: 'bend', bendAngle: 45 },
            label: { text: 'edge', sloped: true, interrupt, gap },
          },
        ],
      });
      return flatten(
        compileTestResult(
          { type: 'scene', version: 1, children: [source] },
          resolveCoreProviderDependencies({ contributions: [createFlowDiagramProviderContribution()] }),
        ).scene.primitives,
      ).filter(item => item.type === 'path' && item.commands.some(command => command.kind === 'cubic'));
    };

    const continuous = compile(false, 4);
    const interrupted = compile(true, 4);

    expect(continuous).toHaveLength(1);
    expect(interrupted).toHaveLength(2);
    expect(compile(true, 12)).not.toEqual(interrupted);
  });

  it('完整的标签字体覆盖尺寸，同时在测量过程中继承系列', () => {
    const fonts: Array<{ size: number; family?: string }> = [];
    const provider = {
      ...layeredFlowLayoutDefinition,
      name: 'measured',
      layout: (...args: Parameters<typeof layeredFlowLayoutDefinition.layout>) =>
        layeredFlowLayoutDefinition.layout(...args),
    };
    const source = FlowDiagramSchema.parse({
      namespace: 'diagram',
      type: 'flow',
      entities: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
      ],
      groups: [],
      layouts: [],
      children: ['a', 'b'],
      relations: [
        {
          source: 'a',
          target: 'b',
          routing: { kind: 'bend' },
          labelFont: { family: 'serif', size: 10 },
          label: { text: 'unique-label', font: { size: 24 }, position: 0.25, interrupt: false },
        },
      ],
    });
    const result = compileTestResult(
      { type: 'scene', version: 1, children: [source] },
      {
        ...resolveCoreProviderDependencies({
          contributions: [
            createFlowDiagramProviderContribution({ flowLayouts: [provider], defaultFlowLayout: provider.name }),
          ],
        }),
        measureText: (text, font) => {
          if (text === 'unique-label') fonts.push(font);
          return {
            width: text.length * font.size,
            height: font.size,
            ascent: font.size * 0.8,
            descent: font.size * 0.2,
          };
        },
      },
    );

    expect(fonts.length).toBeGreaterThan(0);
    expect(fonts.every(font => font.size === 24 && font.family === 'serif')).toBe(true);
    expect(JSON.stringify(result.scene)).toContain('unique-label');
  });

  it('完整标签保留 Core 的默认几何，紧凑标签不生成几何投影', () => {
    const projections: Array<InputFlowLayoutComputation> = [];
    const provider = {
      ...layeredFlowLayoutDefinition,
      name: 'labels',
      layout: (...args: Parameters<typeof layeredFlowLayoutDefinition.layout>) => {
        projections.push(args[0]);
        return layeredFlowLayoutDefinition.layout(...args);
      },
    };
    const source = FlowDiagramSchema.parse({
      namespace: 'diagram',
      type: 'flow',
      entities: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
      ],
      groups: [],
      layouts: [],
      children: ['a', 'b'],
      relations: [
        { source: 'a', target: 'b', label: 'compact' },
        { source: 'a', target: 'b', label: { text: 'full' } },
      ],
    });
    compileTestResult(
      { type: 'scene', version: 1, children: [source] },
      resolveCoreProviderDependencies({
        contributions: [
          createFlowDiagramProviderContribution({ flowLayouts: [provider], defaultFlowLayout: 'labels' }),
        ],
      }),
    );

    expect(projections[0].relations[0]).not.toHaveProperty('labelPlacement');
    expect(projections[0].relations[1].labelPlacement).toEqual({ positionMode: 'step' });

    const empty = FlowDiagramSchema.safeParse({
      ...source,
      relations: [{ source: 'a', target: 'b', label: { text: ' ' } }],
    });

    expect(empty.success).toBe(false);
  });

  it('倾斜保留沿实际参考切线旋转测量尺寸', () => {
    const route: FlowLayoutRoute = {
      kind: 'bend',
      points: [
        [0, 0],
        [100, 100],
      ],
      bendDirection: 'left',
      bendAngle: 0,
    };
    const relation = {
      source: { id: 'a', overlap: 'allow' as const },
      target: { id: 'b', overlap: 'allow' as const },
      direction: 'forward' as const,
      routing: { kind: 'bend' as const, bendAngle: 0 },
      labelSize: { width: 40, height: 10 },
      labelPlacement: { sloped: true },
    };
    const bounds = flowRouteLabelBounds(route, relation)!;

    expect(bounds.width).toBeCloseTo(50 / Math.sqrt(2));
    expect(bounds.height).toBeCloseTo(50 / Math.sqrt(2));
    expect(bounds.x + bounds.width / 2).toBeCloseTo(50);
    expect(bounds.y + bounds.height / 2).toBeCloseTo(50);
    expect(flowRouteLabelBounds(route, { ...relation, labelPlacement: { sloped: false } })).toMatchObject({
      width: 40,
      height: 10,
    });
  });

  it.each(['straight', 'orthogonal', '-|', '|-', 'bend'] as const)('完整标签字段在 %s 上编译', kind => {
    const label: IRPathLabel = {
      text: 'edge',
      textColor: '#123456',
      font: { size: 18 },
      opacity: 0.6,
      position: 'near-end',
      side: 'top',
      distance: 8,
      sloped: true,
      interrupt: true,
      gap: 3,
    };
    const source = FlowDiagramSchema.parse({
      namespace: 'diagram',
      type: 'flow',
      entities: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
      ],
      groups: [],
      layouts: [],
      children: ['a', 'b'],
      relations: [{ source: 'a', target: 'b', label, labelFont: { family: 'serif', size: 10 }, routing: { kind } }],
    });
    const result = compileTestResult(
      { type: 'scene', version: 1, children: [source] },
      resolveCoreProviderDependencies({ contributions: [createFlowDiagramProviderContribution()] }),
    );

    expect(JSON.stringify(result.scene.primitives)).toContain('#123456');
    expect(JSON.stringify(result.scene.primitives)).toContain('serif');
  });
});

it('完整标签的宽度与行高参与布局测量，默认 side 与显式 Core 默认等价', () => {
  const samples: Array<{ width: number; height: number }> = [];
  const provider = {
    ...layeredFlowLayoutDefinition,
    name: 'wrap',
    layout: (...args: Parameters<typeof layeredFlowLayoutDefinition.layout>) => {
      const size = args[0].relations[0].labelSize;
      if (size) samples.push(size);
      return layeredFlowLayoutDefinition.layout(...args);
    },
  };
  const render = (label: IRPathLabel) => {
    const source = FlowDiagramSchema.parse({
      namespace: 'diagram',
      type: 'flow',
      entities: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
      ],
      children: ['a', 'b'],
      relations: [{ source: 'a', target: 'b', routing: { kind: 'straight' }, label }],
    });
    return compileTestResult(
      { type: 'scene', version: 1, children: [source] },
      resolveCoreProviderDependencies({
        contributions: [createFlowDiagramProviderContribution({ flowLayouts: [provider], defaultFlowLayout: 'wrap' })],
      }),
    ).scene;
  };
  const text = 'repeat these words several times';
  const natural = render({ text });
  expect(render({ text, side: 'top' })).toEqual(natural);
  render({ text, maxTextWidth: 45, lineHeight: 2 });
  expect(samples.at(-1)!.width).toBeLessThan(samples[0].width);
  expect(samples.at(-1)!.height).toBeGreaterThan(samples[0].height);
});
