import type { CompileWarning } from '@retikz/core';
import { resolveCoreProviderDependencies, resolveDefaultCoreThemeColors, ThemeMode } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import * as Graph from '../../src';
import { compileTestResult } from '../helpers/compilation';
import { pathPrimitivesOf, primitivesOf } from './test-utils';

const theme = {
  mode: ThemeMode.Light,
  colors: resolveDefaultCoreThemeColors(ThemeMode.Light),
} as const;

const relation = (input: Record<string, unknown> = {}) =>
  Graph.RelationSchema.parse({
    namespace: 'graph',
    type: 'relation',
    source: { id: 'source' },
    target: { id: 'target' },
    role: 'dependency',
    ...input,
  });

const lower = (source: Graph.IRGraphRelation, definitions?: Graph.GraphDefinitionOptions) => {
  const options = Graph.resolveGraphDefinitionOptions(definitions);
  const canonical = Graph.resolveRelation(source, options);

  return Graph.lowerRelation(
    canonical,
    Graph.resolveRelationStructure(canonical, { ...options, theme }),
    Graph.resolveRelationAppearance(canonical, { ...options, theme }),
  );
};

describe('Relation 下沉', () => {
  it.each(['fill', 'fillOpacity', 'fillRule'])('style 分组继续禁止 %s', field => {
    expect(
      Graph.RelationSchema.safeParse({
        namespace: 'graph',
        type: 'relation',
        role: 'association',
        source: { id: 'a' },
        target: { id: 'b' },
        style: { [field]: field === 'fillOpacity' ? 0.5 : field === 'fillRule' ? 'evenodd' : 'red' },
      }).success,
    ).toBe(false);
  });

  it('当省略路由时创建直接源到目标的路由并保留省略的 id', () => {
    const source = relation({
      source: { id: 'source', anchor: 'east', offset: [1, 0] },
      target: { id: 'target', anchor: 'west' },
    });

    expect(lower(source)).toMatchObject({
      type: 'path',
      children: [
        { type: 'step', kind: 'move', to: source.source },
        { type: 'step', kind: 'line', to: source.target },
      ],
    });
    expect(lower(source)).not.toHaveProperty('id');
  });

  it('不将仅 Graph 的 Relation 组传递给下沉的 Core Path', () => {
    const lowered = lower(relation({ group: 'forward' }));

    expect(lowered).not.toHaveProperty('group');
  });

  it('保留显式路由和每个继承的 Core Path 实例字段', () => {
    const route = [
      { type: 'step', kind: 'move', to: [0, 0] },
      { type: 'step', kind: 'line', to: [100, 0] },
    ] as const;
    const lowered = lower(
      relation({
        id: 'request',
        route,
        cornerRadius: 4,
        rotate: 10,
        scale: { x: 1.2, y: 0.8 },
        zIndex: 2,
        animations: [],
        meta: { source: 'author' },
        style: {
          color: '#334155',
          stroke: '#475569',
          strokeWidth: 2,
          shadow: 'sm',
          blendMode: 'multiply',
          dashPattern: [6, 2],
          dashOffset: -1,
          lineCap: 'round',
          lineJoin: 'bevel',
          opacity: { stroke: 0.7, overall: 0.9 },
        },
      }),
    );

    expect(lowered).toMatchObject({
      id: 'request',
      children: route,
      cornerRadius: 4,
      rotate: 10,
      scale: { x: 1.2, y: 0.8 },
      zIndex: 2,
      animations: [],
      meta: { source: 'author' },
      style: {
        color: '#334155',
        stroke: '#475569',
        strokeWidth: 2,
        shadow: 'sm',
        blendMode: 'multiply',
        dashPattern: [6, 2],
        dashOffset: -1,
        lineCap: 'round',
        lineJoin: 'bevel',
        opacity: { stroke: 0.7, overall: 0.9 },
      },
    });
  });

  it('使用 Relation 标签外观作为默认值，并让每个标签覆盖确切的字段', () => {
    const lowered = lower(
      relation({
        labelTextForeground: '#334155',
        labelFont: { family: 'Inter', size: 14 },
        labelOpacity: 0.8,
        labels: [
          { text: 'default', position: 0.25 },
          {
            text: 'precise',
            position: 0.75,
            side: 'top',
            textColor: '#dc2626',
            font: { weight: 'bold' },
            opacity: 0.4,
          },
        ],
      }),
    );

    expect(lowered.label).toEqual([
      {
        text: 'default',
        position: 0.25,
        positionMode: 'step',
        side: 'center',
        textColor: '#334155',
        font: { family: 'Inter', size: 14 },
        opacity: 0.8,
      },
      {
        text: 'precise',
        position: 0.75,
        positionMode: 'step',
        side: 'top',
        textColor: '#dc2626',
        font: { family: 'Inter', size: 14, weight: 'bold' },
        opacity: 0.4,
      },
    ]);
  });

  it('通过 Relation 下沉不变地传递多线 Core TextBlock', () => {
    const text = ['编译', { text: '生成 Scene', fill: 'gray' }];

    expect(lower(relation({ labels: [{ text }] })).label).toMatchObject({ text });
  });

  it.each([
    { role: 'association', shape: 'diamond' },
    { role: 'generalization', shape: 'normal' },
    { role: 'dependency', shape: 'straightBarb' },
    { role: 'flow', shape: 'stealth' },
    { role: 'influence', shape: 'circle' },
  ])('将 $role 默认值下沉为实心路径和目标标记', ({ role, shape }) => {
    const lowered = lower(relation({ role }));

    expect(lowered).toMatchObject({ arrow: { end: { shape } } });
    expect(lowered).not.toHaveProperty('style.dashPattern');
  });

  it('通过方向缩小和稀疏标记覆盖来下沉显式注册的类型', () => {
    const kind = Graph.defineRelationKind({
      kind: 'domain.shared',
      role: 'association',
      description: 'Shared ownership',
      defaultDirection: 'none',
      allowedDirections: ['none'],
      directions: { none: { sourceMarker: { shape: 'openDiamond' }, dashPattern: [4, 2] } },
    });
    const lowered = lower(relation({ role: 'association', kind: kind.kind }), { relationKinds: [kind] });

    expect(lowered).toMatchObject({
      arrow: { start: { shape: 'openDiamond' } },
      style: { dashPattern: [4, 2] },
    });
    expect(lowered.arrow?.end).toBeUndefined();
  });

  it('在 Core Node 和 Scope 目标之间编译直接 Relation', () => {
    const definitions = resolveCoreProviderDependencies({
      contributions: [{ roots: [Graph.relationProviderKey], providers: Graph.createGraphProviders() }],
    });
    const output = compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [
          { type: 'node', id: 'source', position: [0, 0], text: 'source' },
          {
            type: 'scope',
            id: 'target',
            children: [{ type: 'node', position: [100, 0], text: 'target' }],
          },
          relation({
            id: 'edge',
            target: { id: 'target', anchor: 'left' },
            labels: [{ text: 'depends on' }],
          }),
        ],
      },
      { ...definitions, padding: 0 },
    );

    const relationPath = pathPrimitivesOf(output.scene.primitives).find(path => path.id === 'edge');

    expect(relationPath?.arrowEnd?.shape).toBe('straightBarb');
    expect(
      primitivesOf(output.scene.primitives).some(
        primitive => primitive.type === 'text' && primitive.lines.some(line => line.text === 'depends on'),
      ),
    ).toBe(true);
  });

  it('继承 Relation 前景，同时将 Graph 预设字体大小应用于无样式标签', () => {
    const definitions = resolveCoreProviderDependencies({
      contributions: [{ roots: [Graph.relationProviderKey], providers: Graph.createGraphProviders() }],
    });
    const output = compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [
          { type: 'node', id: 'source', position: [0, 0] },
          { type: 'node', id: 'target', position: [100, 0] },
          relation({
            role: 'association',
            direction: 'none',
            style: { color: '#123456' },
            labels: [{ text: 'default label' }],
          }),
        ],
      },
      { ...definitions, padding: 0 },
    );
    const label = primitivesOf(output.scene.primitives).find(
      primitive => primitive.type === 'text' && primitive.lines.some(line => line.text === 'default label'),
    );

    expect(label).toMatchObject({ type: 'text', fill: '#123456', fontSize: 14 });
  });

  it.each([
    { status: 'error', color: theme.colors.semantic.error, structureDashPattern: false, dashPattern: undefined },
    { status: 'success', color: theme.colors.semantic.success, structureDashPattern: false, dashPattern: undefined },
    { status: 'warning', color: theme.colors.semantic.warning, structureDashPattern: false, dashPattern: undefined },
    { status: 'disabled', color: theme.colors.semantic.guide, structureDashPattern: [6, 4], dashPattern: [6, 4] },
  ] as const)(
    '将 Relation 路径和标记的中性 $status 状态解析为 Core 语义颜色',
    ({ status, color, structureDashPattern, dashPattern }) => {
      const options = Graph.resolveGraphDefinitionOptions();
      const canonical = Graph.resolveRelation(relation({ status }), options);
      const structure = Graph.resolveRelationStructure(canonical, { ...options, theme });
      const appearance = Graph.resolveRelationAppearance(canonical, { ...options, theme });

      expect(appearance).toMatchObject({
        style: { color, stroke: color },
        sourceMarker: { color },
        targetMarker: { color },
      });
      expect(structure.dashPattern).toEqual(structureDashPattern);

      const lowered = lower(relation({ status }));

      expect(lowered.style?.dashPattern).toEqual(dashPattern);
      expect(lowered).not.toHaveProperty('status');
    },
  );

  it('将编写的破折号模式保留在匹配的 Relation 规则结构上方', () => {
    const options = Graph.resolveGraphDefinitionOptions();
    const canonical = Graph.resolveRelation(relation({ status: 'disabled', style: { dashPattern: [2, 1] } }), options);

    expect(Graph.resolveRelationStructure(canonical, { ...options, theme }).dashPattern).toEqual([6, 4]);
    expect(lower(relation({ status: 'disabled', style: { dashPattern: [2, 1] } })).style?.dashPattern).toEqual([2, 1]);
  });

  it('允许编写的 Relation 和端点外观覆盖状态主题而不删除状态', () => {
    const options = Graph.resolveGraphDefinitionOptions();
    const canonical = Graph.resolveRelation(
      relation({
        status: 'warning',
        sourceMarker: { color: '#0f766e' },
        targetMarker: { color: '#b45309' },
        style: { color: '#7c3aed' },
      }),
      options,
    );

    expect(canonical.source).toMatchObject({ status: 'warning' });
    expect(Graph.resolveRelationAppearance(canonical, { ...options, theme })).toMatchObject({
      style: { color: '#7c3aed', stroke: '#7c3aed' },
      sourceMarker: { color: '#0f766e' },
      targetMarker: { color: '#b45309' },
    });
  });

  it('将未解析的目标委托给 Core 参考诊断', () => {
    const definitions = resolveCoreProviderDependencies({
      contributions: [{ roots: [Graph.relationProviderKey], providers: Graph.createGraphProviders() }],
    });

    const warnings: Array<CompileWarning> = [];
    compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [{ type: 'node', id: 'source', position: [0, 0] }, relation({ target: { id: 'missing' } })],
      },
      { ...definitions, padding: 0, onWarn: warning => warnings.push(warning) },
    );

    expect(warnings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ message: expect.stringContaining("undefined node id 'missing'") }),
      ]),
    );
  });
});
