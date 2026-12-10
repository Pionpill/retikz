import type { GroupPrimitive, IRPathMark, IRScene, MarkEmitContext, ScenePrimitive } from '@retikz/core';
import { resolveCoreProviderDependencies } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import { extensionArrowDefinitions } from '../../src/arrow';
import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../src/errors';
import {
  BuiltinExtensionMarkName,
  asteriskMarkDefinition,
  asteriskMarkProvider,
  breakMarkDefinition,
  breakMarkProvider,
  bullseyeMarkDefinition,
  bullseyeMarkProvider,
  chevronsMarkDefinition,
  chevronsMarkProvider,
  dashMarkDefinition,
  dashMarkProvider,
  extensionMarkDefinitions,
  extensionMarkProviders,
  halfCircleMarkDefinition,
  halfCircleMarkProvider,
  openPentagonMarkDefinition,
  openPentagonMarkProvider,
  openStarMarkDefinition,
  openStarMarkProvider,
  openTriangleMarkDefinition,
  openTriangleMarkProvider,
  oplusMarkDefinition,
  oplusMarkProvider,
  otimesMarkDefinition,
  otimesMarkProvider,
  pentagonMarkDefinition,
  pentagonMarkProvider,
  ticksMarkDefinition,
  ticksMarkProvider,
  triangleMarkDefinition,
  triangleMarkProvider,
} from '../../src/mark';
import { compileTestResult } from '../helpers/compilation';

const firstGroup = (primitives: ReadonlyArray<ScenePrimitive>): GroupPrimitive | undefined =>
  primitives.find((primitive): primitive is GroupPrimitive => primitive.type === 'group');

const markScene = (marks: ReadonlyArray<IRPathMark>): IRScene => ({
  type: 'scene',
  version: 1,
  children: [
    {
      type: 'path',
      children: [
        { type: 'step', kind: 'move', to: [0, 0] },
        { type: 'step', kind: 'line', to: [100, 0] },
      ],
      marks: [...marks],
    },
  ],
});

const createContext = (params: Record<string, unknown> = {}): MarkEmitContext => ({
  params: params as MarkEmitContext['params'],
  stroke: '#1e293b',
  fill: '#38bdf8',
  strokeWidth: 1.5,
  round: value => Math.round(value * 100) / 100,
});

describe('扩展可选路径标记定义', () => {
  it('全部 14 个标记与 Core 和 Extension 箭头零重名，可同时注册且正常编译', () => {
    const compiled = compileTestResult(
      markScene(
        extensionMarkDefinitions.map((definition, index) => ({
          pos: (index + 1) / (extensionMarkDefinitions.length + 1),
          shape: definition.name,
        })),
      ),
      {
        arrows: extensionArrowDefinitions,
        marks: extensionMarkDefinitions,
      },
    );

    const pathGroup = firstGroup(compiled.scene.primitives);
    const markGroups = (pathGroup?.children ?? []).filter(
      (child): child is GroupPrimitive => child.type === 'group' && child.children.length > 0,
    );
    expect(markGroups).toHaveLength(14);
    expect(extensionMarkDefinitions.map(item => item.name)).toEqual(Object.values(BuiltinExtensionMarkName));
  });

  it('未显式注入 mark 定义时编译失败，通过 provider graph 装配可解析', () => {
    expect(() => compileTestResult(markScene([{ pos: 0.5, shape: 'oplus' }]))).toThrow(/Unknown provider 'oplus'/i);

    const resolved = resolveCoreProviderDependencies({
      contributions: [
        {
          roots: [{ capability: 'mark', name: BuiltinExtensionMarkName.Oplus }],
          providers: extensionMarkProviders,
        },
      ],
    });
    expect(resolved.marks).toEqual([oplusMarkDefinition]);
  });

  it('oplus 与 otimes 支持默认空心和 params.filled 填充模式', () => {
    const hollowOplus = [...oplusMarkDefinition.emit(createContext())];
    expect(hollowOplus).toHaveLength(2);
    expect(hollowOplus[0]).toMatchObject({ type: 'ellipse', cx: 5, cy: 5, fill: 'none', stroke: '#1e293b' });

    const filledOplus = [...oplusMarkDefinition.emit(createContext({ filled: true }))];
    expect(filledOplus[0]).toMatchObject({ type: 'ellipse', fill: '#38bdf8', stroke: '#1e293b' });

    const filledOtimesFallback = [...otimesMarkDefinition.emit({ ...createContext({ filled: true }), fill: 'none' })];
    expect(filledOtimesFallback[0]).toMatchObject({ type: 'ellipse', fill: '#1e293b', stroke: '#1e293b' });
  });

  it('asterisk 支持 6 射线与 8 射线配置', () => {
    const six = [...asteriskMarkDefinition.emit(createContext())];
    expect(six).toHaveLength(1);
    expect(six[0]?.type === 'path' ? six[0].commands.filter(c => c.kind === 'move').length : 0).toBe(3);

    const eight = [...asteriskMarkDefinition.emit(createContext({ rays: 8 }))];
    expect(eight[0]?.type === 'path' ? eight[0].commands.filter(c => c.kind === 'move').length : 0).toBe(4);
  });

  it('ticks 支持 count、angle 与 spacing 参数', () => {
    const single = [...ticksMarkDefinition.emit(createContext())];
    expect(single[0]?.type === 'path' ? single[0].commands : []).toEqual([
      { kind: 'move', to: [5, 1] },
      { kind: 'line', to: [5, 9] },
    ]);

    const triple = [...ticksMarkDefinition.emit(createContext({ count: 3, spacing: 2 }))];
    const moves = triple[0]?.type === 'path' ? triple[0].commands.filter(c => c.kind === 'move') : [];
    expect(moves.map(c => c.to[0])).toEqual([3, 5, 7]);

    const slanted = [...ticksMarkDefinition.emit(createContext({ angle: 30 }))];
    const commands = slanted[0]?.type === 'path' ? slanted[0].commands : [];
    expect(commands[0]?.kind === 'move' ? commands[0].to[0] : 0).not.toBe(5);
    expect(commands[1]?.kind === 'line' ? commands[1].to[0] : 0).not.toBe(5);
  });

  it('chevrons 支持 1 到 3 个折角和 spacing', () => {
    const defaultTwo = [...chevronsMarkDefinition.emit(createContext())];
    expect(defaultTwo[0]?.type === 'path' ? defaultTwo[0].commands.filter(c => c.kind === 'move').length : 0).toBe(2);

    const three = [...chevronsMarkDefinition.emit(createContext({ count: 3, spacing: 2.5 }))];
    expect(three[0]?.type === 'path' ? three[0].commands.filter(c => c.kind === 'move').length : 0).toBe(3);
  });

  it('halfCircle 支持四个方向且产出圆环与半侧填充', () => {
    for (const side of ['left', 'right', 'top', 'bottom'] as const) {
      const primitives = [...halfCircleMarkDefinition.emit(createContext({ side }))];
      expect(primitives).toHaveLength(2);
      expect(primitives[0]).toMatchObject({ type: 'path', fill: '#38bdf8' });
      expect(primitives[1]).toMatchObject({ type: 'ellipse', fill: 'none', stroke: '#1e293b' });
    }
  });

  it('breakMark 支持 wave 与 zigzag 两种风格', () => {
    const wave = [...breakMarkDefinition.emit(createContext({ style: 'wave' }))];
    expect(wave[0]?.type === 'path' ? wave[0].commands.some(c => c.kind === 'cubic') : false).toBe(true);

    const zigzag = [...breakMarkDefinition.emit(createContext({ style: 'zigzag' }))];
    expect(zigzag[0]?.type === 'path' ? zigzag[0].commands.some(c => c.kind === 'cubic') : false).toBe(false);
    expect(zigzag[0]?.type === 'path' ? zigzag[0].commands.filter(c => c.kind === 'move').length : 0).toBe(2);
  });

  it('halfCircle 与 bullseye 经 Core 仅传 color 编译时外环描边可见（不退化为 none）', () => {
    const compiled = compileTestResult(
      markScene([
        { pos: 0.3, shape: 'halfCircle', color: '#0891b2' },
        { pos: 0.7, shape: 'bullseye', color: '#dc2626' },
      ]),
      { marks: [halfCircleMarkDefinition, bullseyeMarkDefinition] },
    );
    const pathGroup = firstGroup(compiled.scene.primitives);
    const markGroups = (pathGroup?.children ?? []).filter(
      (child): child is GroupPrimitive => child.type === 'group' && child.children.length > 0,
    );
    expect(markGroups).toHaveLength(2);
    const halfCircleRing = markGroups[0]?.children.find(child => child.type === 'ellipse');
    const bullseyeRing = markGroups[1]?.children.find(child => child.type === 'ellipse' && child.fill === 'none');
    expect(halfCircleRing).toMatchObject({ type: 'ellipse', fill: 'none', stroke: '#0891b2' });
    expect(bullseyeRing).toMatchObject({ type: 'ellipse', fill: 'none', stroke: '#dc2626' });
  });

  it('无参 mark 拒绝未知 params 字段，带参 mark 拒绝非法值并抛出 AuthoringInvalid', () => {
    const badCases: Array<{ invoke: () => void; markName: string; field?: string }> = [
      { invoke: () => [...dashMarkDefinition.emit(createContext({ extra: true }))], markName: 'dash' },
      { invoke: () => [...openStarMarkDefinition.emit(createContext({ rays: 5 }))], markName: 'openStar' },
      { invoke: () => [...triangleMarkDefinition.emit(createContext({ foo: 1 }))], markName: 'triangle' },
      { invoke: () => [...ticksMarkDefinition.emit(createContext({ count: 4 }))], markName: 'ticks', field: 'count' },
      { invoke: () => [...ticksMarkDefinition.emit(createContext({ angle: 90 }))], markName: 'ticks', field: 'angle' },
      {
        invoke: () => [...ticksMarkDefinition.emit(createContext({ spacing: 0 }))],
        markName: 'ticks',
        field: 'spacing',
      },
      {
        invoke: () => [...chevronsMarkDefinition.emit(createContext({ count: 0 }))],
        markName: 'chevrons',
        field: 'count',
      },
      {
        invoke: () => [...asteriskMarkDefinition.emit(createContext({ rays: 5 }))],
        markName: 'asterisk',
        field: 'rays',
      },
      {
        invoke: () => [...halfCircleMarkDefinition.emit(createContext({ side: 'center' }))],
        markName: 'halfCircle',
        field: 'side',
      },
      {
        invoke: () => [...breakMarkDefinition.emit(createContext({ style: 'dot' }))],
        markName: 'breakMark',
        field: 'style',
      },
    ];

    for (const { invoke, markName, field } of badCases) {
      let caught: unknown;
      try {
        invoke();
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(RetikzExtensionError);
      const err = caught as RetikzExtensionError;
      expect(err.code).toBe(RetikzExtensionErrorCode.AuthoringInvalid);
      expect(err.message).toContain(markName);
      if (field !== undefined) expect(err.message).toContain(`.${field}`);
    }
  });

  it('每个静态 provider 返回精确的 Definition 实例', () => {
    const pairs = [
      [oplusMarkProvider, oplusMarkDefinition],
      [otimesMarkProvider, otimesMarkDefinition],
      [asteriskMarkProvider, asteriskMarkDefinition],
      [dashMarkProvider, dashMarkDefinition],
      [openStarMarkProvider, openStarMarkDefinition],
      [ticksMarkProvider, ticksMarkDefinition],
      [chevronsMarkProvider, chevronsMarkDefinition],
      [triangleMarkProvider, triangleMarkDefinition],
      [openTriangleMarkProvider, openTriangleMarkDefinition],
      [pentagonMarkProvider, pentagonMarkDefinition],
      [openPentagonMarkProvider, openPentagonMarkDefinition],
      [halfCircleMarkProvider, halfCircleMarkDefinition],
      [bullseyeMarkProvider, bullseyeMarkDefinition],
      [breakMarkProvider, breakMarkDefinition],
    ] as const;

    for (const [provider, definition] of pairs) {
      expect(provider.key).toEqual({ capability: 'mark', name: definition.name });
      expect(provider.makeDefinition([])).toBe(definition);
    }
  });
});
