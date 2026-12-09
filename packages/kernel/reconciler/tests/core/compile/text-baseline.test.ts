import { describe, expect, it, vi } from 'vitest';
import { literal } from 'zod';

import type {
  IRChild,
  IRScene,
  LayoutAlignmentGuide,
  LayoutChildResult,
  ScenePrimitive,
  TextMeasurer,
  TextPrimitive,
} from '../../../../core/src';
import {
  CompositeBaseSchema,
  defineComposite,
  LayoutChildProbeKind,
  naturalLayoutProposal,
} from '../../../../core/src';
import type { TexLowerer } from '../../../../core/src/compile/text';
import { calculateAlphabeticBaselineY } from '../../../../core/src/compile/text';
import { ASCENT_FACTOR, DESCENT_FACTOR } from '../../../../core/src/compile/text/helpers';
import { compileTestResult } from '../../helpers/compilation';
import { sceneRectangles } from '../../helpers/scene-rectangles';

const fixedMeasurer: TextMeasurer = text => ({
  width: text.length * 10,
  height: 10,
  ascent: 8,
  descent: 2,
});

const sceneOf = (child: IRChild): IRScene => ({
  version: 1,
  type: 'scene',
  children: [child],
});

const probeGuidesOf = (child: IRChild, measureText: TextMeasurer): ReadonlyArray<LayoutAlignmentGuide> | undefined => {
  let guides: ReadonlyArray<LayoutAlignmentGuide> | undefined;
  const inspector = defineComposite({
    namespace: 'test',
    type: 'baselineInspector',
    schema: CompositeBaseSchema.extend({
      namespace: literal('test'),
      type: literal('baselineInspector'),
    }),
    compile: (_node, context) => {
      const probe = context.layoutChild(child, naturalLayoutProposal);
      if (probe.kind === LayoutChildProbeKind.Failed) return context.raise(probe.failure);

      guides = probe.result.alignmentGuides;

      return { children: [] };
    },
  });

  compileTestResult(sceneOf({ namespace: 'test', type: 'baselineInspector' }), {
    composites: [inspector],
    measureText,
    padding: 0,
  });

  return guides;
};

const probeEmissionOf = (child: IRChild, measureText: TextMeasurer, precision?: number, lowerTex?: TexLowerer) => {
  let guides: ReadonlyArray<LayoutAlignmentGuide> | undefined;
  let allocationHeight: number | undefined;
  let visualBounds: LayoutChildResult['visualBounds'] | undefined;
  const inspector = defineComposite({
    namespace: 'test',
    type: 'baselineEmissionInspector',
    schema: CompositeBaseSchema.extend({
      namespace: literal('test'),
      type: literal('baselineEmissionInspector'),
    }),
    compile: (_node, context) => {
      const probe = context.layoutChild(child, naturalLayoutProposal);
      if (probe.kind === LayoutChildProbeKind.Failed) return context.raise(probe.failure);

      guides = probe.result.alignmentGuides;
      allocationHeight = probe.result.allocationBounds.height;
      visualBounds = probe.result.visualBounds;

      return { children: [context.replay(probe.result)] };
    },
  });
  const result = compileTestResult(sceneOf({ namespace: 'test', type: 'baselineEmissionInspector' }), {
    composites: [inspector],
    measureText,
    padding: 0,
    precision,
    lowerTex,
  });

  return { guides, allocationHeight, visualBounds, primitives: result.scene.primitives };
};

const emittedTextPrimitives = (primitives: ReadonlyArray<ScenePrimitive>): Array<TextPrimitive> => {
  const textPrimitives: Array<TextPrimitive> = [];

  const visit = (primitive: ScenePrimitive): void => {
    if (primitive.type === 'group') {
      primitive.children.forEach(visit);
    } else if (primitive.type === 'text') {
      textPrimitives.push(primitive);
    }
  };

  primitives.forEach(visit);

  return textPrimitives;
};

const emittedPhysicalBaselines = (primitives: ReadonlyArray<ScenePrimitive>): Array<number> => {
  const baselines: Array<number> = [];

  const visit = (primitive: ScenePrimitive): void => {
    if (primitive.type === 'group') {
      primitive.children.forEach(visit);
      return;
    }

    if (primitive.type !== 'text') return;
    if (primitive.baseline !== 'alphabetic') throw new Error('expected alphabetic Node text emission');

    primitive.lines.forEach((_line, index) => baselines.push(primitive.y + index * primitive.lineHeight));
  };

  primitives.forEach(visit);

  return baselines;
};

const emittedFirstLastBaselines = (primitives: ReadonlyArray<ScenePrimitive>): Array<number> => {
  const baselines = emittedPhysicalBaselines(primitives);
  return baselines.length === 0 ? [] : [baselines[0], baselines[baselines.length - 1]];
};

/**
 * 任意 baseline 锚点 → 首行 alphabetic 基线 y 的折算
 * @description core 统一把 top/middle/bottom 折算成 alphabetic（唯一在 canvas textBaseline 与
 *   SVG dominant-baseline 两套模型里定义一致的基线），把垂直定位从两个 adapter 上移到编译期，
 *   消除「同名异义」导致的跨后端基线漂移。断言折算后文本块的视觉边界落在关键字所指位置，
 *   对 ascent/descent 近似常量的取值鲁棒
 */
describe('calculateAlphabeticBaselineY', () => {
  const fontSize = 16;
  const lineHeight = 20;
  const asc = fontSize * ASCENT_FACTOR;
  const desc = fontSize * DESCENT_FACTOR;
  const baselineY = (baseline: 'top' | 'middle' | 'bottom' | 'alphabetic', lineCount: number) =>
    calculateAlphabeticBaselineY({ y: 100, baseline, lineCount, lineHeight, fontSize });

  it('alphabetic 锚点原样返回（首行基线 = 锚点）', () => {
    expect(baselineY('alphabetic', 1)).toBe(100);
  });

  it('top 单行：块顶（ascent 线）落在锚点', () => {
    const b = baselineY('top', 1);

    expect(b - asc).toBeCloseTo(100, 10);
  });

  it('bottom 单行：块底（descent 线）落在锚点', () => {
    const b = baselineY('bottom', 1);

    expect(b + desc).toBeCloseTo(100, 10);
  });

  it('middle 单行：视觉中心落在锚点', () => {
    const b = baselineY('middle', 1);
    const top = b - asc;
    const bottom = b + desc;

    expect((top + bottom) / 2).toBeCloseTo(100, 10);
  });

  it('middle 多行：整块视觉中心落在锚点（绕锚点对称居中）', () => {
    const n = 3;
    const b = baselineY('middle', n);
    const top = b - asc;
    const bottom = b + (n - 1) * lineHeight + desc;

    expect((top + bottom) / 2).toBeCloseTo(100, 10);
  });

  it('top 多行：块顶（首行 ascent 线）落在锚点', () => {
    const n = 2;
    const b = baselineY('top', n);

    expect(b - asc).toBeCloseTo(100, 10);
  });

  it('bottom 多行：块底（末行 descent 线）落在锚点', () => {
    const n = 2;
    const b = baselineY('bottom', n);

    expect(b + (n - 1) * lineHeight + desc).toBeCloseTo(100, 10);
  });
});

describe('Node 布局对齐基线', () => {
  it.each([
    ['iiii', 15.744],
    ['WWWW', 50.304],
    ['输入 Input', 71.152],
    ['输出 Output', 82.928],
  ])('默认度量按「%s」正文定宽并将 alphabetic 基线置于中心下方', (text, width) => {
    const { scene } = compileTestResult(
      sceneOf({
        type: 'node',
        position: [0, 0],
        text,
        style: { font: { size: 16 } },
        layout: { padding: 0 },
      }),
      { precision: 6 },
    );

    expect(sceneRectangles(scene).map(node => node.rect)).toMatchObject([{ x: 0, y: 0, width, height: 19.2 }]);
    expect(emittedPhysicalBaselines(scene.primitives)).toEqual([4.8]);
  });

  it('同一宽度限制下窄字母保持单行、宽字母在空格处折行', () => {
    const lines = (text: string) => {
      const { scene } = compileTestResult(
        sceneOf({
          type: 'node',
          position: [0, 0],
          text,
          style: { font: { size: 16 } },
          layout: { padding: 0, maxTextWidth: 32 },
        }),
      );
      return emittedTextPrimitives(scene.primitives).flatMap(primitive => primitive.lines.map(line => line.text));
    };
    expect(lines('ii ii')).toEqual(['ii ii']);
    expect(lines('WW WW')).toEqual(['WW', 'WW']);
  });

  it('显式只返回宽高的测量器保留对称基线', () => {
    const { scene } = compileTestResult(
      sceneOf({ type: 'node', position: [0, 0], text: 'WWWW', layout: { padding: 0 } }),
      { measureText: () => ({ width: 37, height: 20 }) },
    );
    expect(sceneRectangles(scene).map(node => node.rect)).toMatchObject([{ width: 37, height: 20 }]);
    expect(emittedPhysicalBaselines(scene.primitives)).toEqual([0]);
  });

  it('对相同的第一个和最后一个基线使用相同的单个物理线路度量', () => {
    const measureText = vi.fn<TextMeasurer>(fixedMeasurer);

    expect(
      probeGuidesOf(
        {
          type: 'node',
          position: [4, 10],
          text: 'A',
          layout: { lineHeight: 20, padding: 0, margin: 0 },
        },
        measureText,
      ),
    ).toEqual([
      { name: 'first-baseline', dimension: 'y', position: 13 },
      { name: 'last-baseline', dimension: 'y', position: 13 },
    ]);
    expect(measureText).toHaveBeenCalledTimes(1);
  });

  it('在各自行槽内按每行实际度量确定基线', () => {
    const measureText = vi.fn<TextMeasurer>(text => ({
      width: text.length * 10,
      height: 10,
      ascent: text === 'A' ? 8 : 6,
      descent: text === 'A' ? 2 : 4,
    }));

    expect(
      probeGuidesOf(
        {
          type: 'node',
          position: [4, 10],
          text: ['A', 'B'],
          layout: { lineHeight: 20, padding: 0, margin: 0 },
        },
        measureText,
      ),
    ).toEqual([
      { name: 'first-baseline', dimension: 'y', position: 3 },
      { name: 'last-baseline', dimension: 'y', position: 21 },
    ]);
    expect(measureText).toHaveBeenCalledTimes(2);
  });

  it('不会为没有正文的儿童发明基线辅助线', () => {
    expect(
      probeGuidesOf(
        {
          type: 'path',
          children: [
            { type: 'step', kind: 'move', to: [0, 0] },
            { type: 'step', kind: 'line', to: [10, 0] },
          ],
        },
        fixedMeasurer,
      ),
    ).toBeUndefined();
    expect(
      probeGuidesOf(
        {
          type: 'node',
          position: [0, 0],
          layout: { padding: 0, margin: 0 },
        },
        fixedMeasurer,
      ),
    ).toBeUndefined();
  });

  it('对引导和发射的单条物理线使用相同的权威基线', () => {
    const output = probeEmissionOf(
      {
        type: 'node',
        position: [4, 10],
        text: 'A',
        layout: { lineHeight: 20, padding: 0, margin: 0 },
      },
      fixedMeasurer,
    );

    expect(emittedFirstLastBaselines(output.primitives)).toEqual(output.guides?.map(guide => guide.position));
  });

  it('内容超出指定行高时扩展行槽并同步输出基线', () => {
    const output = probeEmissionOf(
      {
        type: 'node',
        position: [4, 10],
        text: ['A', 'B'],
        layout: { lineHeight: 20, padding: 0, margin: 0 },
      },
      text => ({ width: text.length * 10, height: 24, ascent: 16, descent: 8 }),
    );

    expect(output.allocationHeight).toBe(48);
    expect(output.guides).toEqual([
      { name: 'first-baseline', dimension: 'y', position: 2 },
      { name: 'last-baseline', dimension: 'y', position: 26 },
    ]);
    expect(emittedPhysicalBaselines(output.primitives)).toEqual([2, 26]);
  });

  it('不同行度量产生独立基线和对应的文字图元', () => {
    const output = probeEmissionOf(
      {
        type: 'node',
        position: [4, 10],
        text: ['A', 'B'],
        style: { opacity: { fill: 0, stroke: 0 } },
        layout: { lineHeight: 20, padding: 0, margin: 0 },
      },
      text => ({
        width: text.length * 10,
        height: 10,
        ascent: text === 'A' ? 8 : 6,
        descent: text === 'A' ? 2 : 4,
      }),
    );

    expect(output.guides).toEqual([
      { name: 'first-baseline', dimension: 'y', position: 3 },
      { name: 'last-baseline', dimension: 'y', position: 21 },
    ]);
    expect(emittedPhysicalBaselines(output.primitives)).toEqual([3, 21]);
    expect(emittedTextPrimitives(output.primitives)).toHaveLength(2);
    expect(emittedTextPrimitives(output.primitives).map(text => text.lines.length)).toEqual([1, 1]);
    expect(output.visualBounds).toEqual({ x: -1, y: -7, width: 10, height: 28 });
  });

  it('基线辅助线与逐行输出使用相同圆整精度', () => {
    const output = probeEmissionOf(
      {
        type: 'node',
        position: [4, 10],
        text: ['A', 'B'],
        style: { opacity: { fill: 0, stroke: 0 } },
        layout: { lineHeight: 20.26, padding: 0, margin: 0 },
      },
      text => ({
        width: text.length * 10,
        height: 10,
        ascent: text === 'A' ? 8 : 6,
        descent: text === 'A' ? 2 : 4,
      }),
      1,
    );

    expect(output.guides).toEqual([
      { name: 'first-baseline', dimension: 'y', position: 2.9 },
      { name: 'last-baseline', dimension: 'y', position: 21.1 },
    ]);
    expect(emittedPhysicalBaselines(output.primitives)).toEqual([2.9, 21.1]);
    expect(emittedTextPrimitives(output.primitives)).toHaveLength(2);
    expect(output.visualBounds).toMatchObject({ x: -1, y: -7.1, width: 10 });
    expect(output.visualBounds?.height).toBeCloseTo(28.2);
  });

  it('使用每个混合/TeX 线真正的圆形基线，而不是分组的普通 lineHeight 间距', () => {
    const lowerTex: TexLowerer = () => ({ paths: [], width: 1, height: 1, depth: 0 });
    const output = probeEmissionOf(
      {
        type: 'node',
        position: [4, 7.04],
        text: [{ segments: [{ text: 'A' }, { tex: 'x' }] }, { segments: [{ text: 'B' }, { tex: 'x' }] }],
        layout: { lineHeight: 20, padding: 0, margin: 0 },
      },
      text =>
        text === 'A'
          ? { width: 10, height: 10, ascent: 8, descent: 2 }
          : { width: 10, height: 24, ascent: 20, descent: 4 },
      1,
      lowerTex,
    );

    expect(emittedPhysicalBaselines(output.primitives)).toEqual([-2, 25]);
    expect(output.guides?.map(guide => guide.position)).toEqual([-2, 25]);
    expect(emittedTextPrimitives(output.primitives)).toHaveLength(2);
  });
});
