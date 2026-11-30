import { describe, expect, it } from 'vitest';
import { literal, strictObject, string } from 'zod';

import { definePath, PathSchema, resolveArrowRegistry, resolvePathRegistry } from '../../src';
import { resolvePathAnimations } from '../../src/resolve/path';
import { resolveScopeDefaults } from '../../src/resolve/style';
import type { IRPathBase } from '../../src/schemas';
import { resolvePathWithBuiltinProviders, resolveStrokePathWithBuiltinProviders } from './path-helper';

const steps = [
  { type: 'step' as const, kind: 'move' as const, to: [0, 0] as [number, number] },
  { type: 'step' as const, kind: 'line' as const, to: [10, 0] as [number, number] },
];

const path = (overrides: Partial<IRPathBase> = {}): IRPathBase => ({
  type: 'path',
  children: steps,
  ...overrides,
});

describe('解析/路径提供者绑定', () => {
  it('同一路径的普通标签继承相同字号，但块与片段拥有独立字体', () => {
    const labels = resolvePathWithBuiltinProviders(path({ label: [{ text: 'A' }, { text: 'B' }] })).canon.label!;
    const [first, second] = labels.map(label => label.text);
    const segment = first.lines[0].segments[0];
    expect(first.font).toEqual(second.font);
    expect(first.font).not.toBe(second.font);
    expect(segment).toMatchObject({ text: 'A', font: first.font });
    if ('font' in segment) expect(segment.font).not.toBe(first.font);
    expect(second.lines[0].plainText).toBe('B');
  });

  it('有效动画保留输入身份，过滤非法轨道仍逐次报告原始位置且不修改输入', () => {
    const valid: IRPathBase = {
      type: 'path',
      animations: [{ property: 'opacity', duration: 100, keyframes: [{ at: 0, value: 0 }] }],
    };
    const warnings: Array<{ code: string; path: ReadonlyArray<string | number> }> = [];
    const warn = (warning: { code: string; path: ReadonlyArray<string | number> }) => warnings.push(warning);
    expect(resolvePathAnimations(valid, ['children', 0], warn)).toBe(valid);
    const mixed: IRPathBase = {
      ...valid,
      animations: [
        ...valid.animations!,
        { property: 'viewBox', duration: 100, keyframes: [{ at: 0, value: [0, 0, 10, 10] }] },
      ],
    };
    expect(resolvePathAnimations(mixed, ['children', 1], warn).animations).toEqual(valid.animations);
    expect(resolvePathAnimations(mixed, ['children', 1], warn).animations).toEqual(valid.animations);
    expect(mixed.animations).toHaveLength(2);
    expect(warnings.map(warning => warning.path)).toEqual([
      ['children', 1, 'animations', 1],
      ['children', 1, 'animations', 1],
    ]);
    expect(resolvePathAnimations({ type: 'path', animations: [] }, [], warn).animations).toBeUndefined();
  });

  it('先合并标签模式与显式几何，再补依赖模式的几何默认值', () => {
    const inherited = resolveScopeDefaults({ path: { label: { positionMode: 'length' } } });
    const byLength = resolvePathWithBuiltinProviders(path({ label: { text: 'label' } }), { scopeDefaults: inherited });
    expect(byLength.canon.label?.[0]).toMatchObject({ positionMode: 'length', positionGeometry: 'rounded' });
    const byStep = resolvePathWithBuiltinProviders(path({ label: { text: 'label', positionMode: 'step' } }), {
      scopeDefaults: inherited,
    });
    expect(byStep.canon.label?.[0]).toMatchObject({ positionMode: 'step', positionGeometry: 'original' });
    const explicitGeometry = resolveScopeDefaults({
      path: { label: { positionMode: 'length', positionGeometry: 'rounded' } },
    });
    const overridden = resolvePathWithBuiltinProviders(path({ label: { text: 'label', positionMode: 'step' } }), {
      scopeDefaults: explicitGeometry,
    });
    expect(overridden.canon.label?.[0]).toMatchObject({ positionMode: 'step', positionGeometry: 'rounded' });
  });
  it('绑定内置和自定义路径定义并解析一次选项', () => {
    const custom = definePath({
      name: 'highlight',
      schema: PathSchema.extend({
        kind: literal('highlight'),
        kindOptions: strictObject({ stroke: string() }),
      }),
      compile: () => null,
    });
    const resolution = resolvePathWithBuiltinProviders(path({ kind: 'highlight', kindOptions: { stroke: 'gold' } }), {
      pathRegistry: resolvePathRegistry([custom]),
    });

    expect(resolution.definition.name).toBe('highlight');
    expect(resolution.definition).toBe(custom);
    expect(resolution.canon.kindOptions).toEqual({ stroke: 'gold' });
    expect(resolvePathWithBuiltinProviders(path()).definition.name).toBe('stroke');
  });

  it('在自定义严格路径定义 schema 解析标签之前报告不支持的显式中断', () => {
    const strictRibbon = definePath({
      name: 'ribbon',
      schema: PathSchema.extend({
        kind: literal('ribbon'),
        label: strictObject({ text: string() }).optional(),
      }),
      compile: () => null,
    });

    expect(() =>
      resolvePathWithBuiltinProviders(path({ kind: 'ribbon', label: { text: 'unsupported', interrupt: false } }), {
        pathRegistry: resolvePathRegistry([strictRibbon]),
      }),
    ).toThrow(/label\.interrupt.*built-in stroke path/i);
  });

  it('报告宿主阵列和步骤标签定位器处已填充的行程中断请求', () => {
    expect(() =>
      resolvePathWithBuiltinProviders(
        path({
          label: [{ text: 'host', interrupt: true }],
          style: { fill: 'gold' },
        }),
      ),
    ).toThrow(/label\[0\]\.interrupt.*filled stroke path/i);

    expect(() =>
      resolvePathWithBuiltinProviders(
        path({
          children: [steps[0], { type: 'step', kind: 'line', to: [10, 0], label: { text: 'step', interrupt: true } }],
          style: { fill: 'gold' },
        }),
      ),
    ).toThrow(/children\[1\]\.label\.interrupt.*filled stroke path/i);

    expect(
      resolvePathWithBuiltinProviders(
        path({
          label: { text: 'continuous', interrupt: false },
          style: { fill: 'gold' },
        }),
      ).canon.label,
    ).toMatchObject([{ text: { lines: [{ plainText: 'continuous' }] }, interrupt: false }]);
  });

  it('通过解析器注册表诊断未知路径定义失败', () => {
    expect(() =>
      resolvePathWithBuiltinProviders(path({ kind: 'missing' }), { pathRegistry: resolvePathRegistry() }),
    ).toThrow(/Unknown provider 'missing'.*available: stroke/s);
  });

  it('从解析器报告未知的箭头名称', () => {
    expect(() =>
      resolveStrokePathWithBuiltinProviders(path({ arrow: { end: { shape: 'missing-arrow' } } }), {
        irPath: ['children', 0],
      }),
    ).toThrow(/Unknown provider 'missing-arrow'.*available:/s);
  });

  it('在标记发出之前绑定箭头空心视觉默认值和几何形状', () => {
    const arrow = {
      name: 'hollowProbe',
      hollow: true,
      backX: 1,
      lineContactX: 2,
      emit: () => [],
    };
    const mark = { shape: 'hollowProbe', length: 12, scale: 2 };
    const resolution = resolveStrokePathWithBuiltinProviders(path({ arrow: { end: mark } }), {
      arrowRegistry: resolveArrowRegistry([arrow]),
    });
    const resolvedMark = resolution.canon.arrow?.end;
    if (resolvedMark === undefined) throw new Error('Expected endpoint arrow');
    const arrowResolution = resolution.stroke.arrows.get(resolvedMark);

    expect(arrowResolution?.definition).toBe(arrow);
    expect(arrowResolution?.mark.fill).toBeUndefined();
    expect(arrowResolution?.mark).toMatchObject({ length: 12, scale: 2, width: 8 });
    expect(arrowResolution?.geometry.contactX).toBe(2 - 1.5 / 2);
    expect(arrowResolution?.geometry).toHaveProperty('visualBackX', 1 - 1.5 / 2);
    expect(arrowResolution?.geometry.resolvedLength).toBe(24);
    expect(arrowResolution?.geometry.shrink).toBeGreaterThan(0);
  });

  it('在编译消费前拒绝解析后非有限的 visual back 值', () => {
    const arrow = {
      name: 'overflowBack',
      backX: -Number.MAX_VALUE,
      lineContactX: 0,
      tipX: 1,
      outerInset: Number.MAX_VALUE,
      defaultLength: 0.1,
      emit: () => [],
    };

    expect(() =>
      resolveStrokePathWithBuiltinProviders(path({ arrow: { end: { shape: arrow.name, endpointOverlap: 0 } } }), {
        arrowRegistry: resolveArrowRegistry([arrow]),
      }),
    ).toThrow(/resolved visual back.*non-finite/i);
  });
});

describe('继承样式后的路径中断', () => {
  it('在拒绝请求的标签中断之前使用级联填充', () => {
    expect(() =>
      resolvePathWithBuiltinProviders(
        {
          type: 'path',
          label: { text: 'filled', interrupt: true },
          children: [
            { type: 'step', kind: 'move', to: [0, 0] },
            { type: 'step', kind: 'line', to: [10, 0] },
          ],
        },
        {
          scopeDefaults: resolveScopeDefaults({ path: { style: { fill: 'red' } } }),
        },
      ),
    ).toThrow(/label\.interrupt.*filled stroke path/i);
  });
});
