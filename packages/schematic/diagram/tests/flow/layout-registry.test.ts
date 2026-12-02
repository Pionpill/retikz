import { DEFAULT_CANONICAL_THEME } from '@retikz/core';
import { RetikzError } from '@retikz/foundation';
import { describe, expect, it } from 'vitest';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../src/errors';
import type { FlowLayoutDefinition } from '../../src/flow';
import { defineFlowLayout, FlowDiagramSchema, createFlowLayoutCatalog } from '../../src/flow';
import { resolveFlowLayoutRegistry, resolveFlowThemeRegistry } from '../../src/flow/providers';
import { assertFlowLayoutCapabilities, resolveFlowDiagram } from '../../src/flow/resolve';
import { parseTestFlowDiagram } from './fixtures';

const customDefinition = (name = 'custom'): FlowLayoutDefinition =>
  defineFlowLayout({
    name,
    description: 'Custom straight-only Flow layout.',
    capabilities: {
      placementKinds: ['linear', 'grid'],
      compoundScopes: false,
      groupEndpoints: false,
      crossScopeRelations: false,
      cycles: false,
      selfLoops: false,
      parallelRelations: false,
      endpointPlacement: false,
      relationLabels: false,
      relationDirections: ['forward'],
      routing: [{ kind: 'straight' }],
    },
    defaults: {
      direction: 'down',
      nodeGap: 10,
      rankGap: 20,
      placementGap: { horizontal: 10, vertical: 10 },
      routing: { kind: 'straight' },
    },
    layout: () => ({ elements: [], relations: [] }),
  });

describe('Flow Layout 注册表和目录', () => {
  it('首先保留内置函数，删除重复身份并选择一个显式运行时默认值', () => {
    const custom = customDefinition();
    const resolved = resolveFlowLayoutRegistry({
      flowLayouts: [custom, custom],
      defaultFlowLayout: 'custom',
    });

    expect([...resolved.layouts.keys()]).toEqual(['layered', 'custom']);
    expect(resolved.defaultLayout).toBe(custom);
  });

  it('拒绝同名不同身份和未知默认值，没有后写优先的回退', () => {
    const custom = customDefinition();

    for (const [run, code] of [
      [
        () => resolveFlowLayoutRegistry({ flowLayouts: [custom, customDefinition()] }),
        RetikzDiagramErrorCode.ProviderDefinitionDuplicate,
      ],
      [
        () => resolveFlowLayoutRegistry({ flowLayouts: [custom], defaultFlowLayout: 'missing' }),
        RetikzDiagramErrorCode.ProviderDefinitionNotRegistered,
      ],
    ] as const) {
      try {
        run();

        expect.unreachable('Expected Flow Layout registry failure');
      } catch (error) {
        if (!(error instanceof RetikzDiagramError)) throw error;

        expect(error.code).toBe(code);
        expect(error.details).toMatchObject({ capability: 'flow-layout' });
      }
    }
  });

  it('从调度注册表中投影 JSON 安全目录，并且只有一个默认值', () => {
    const catalog = createFlowLayoutCatalog({ flowLayouts: [customDefinition()], defaultFlowLayout: 'custom' });

    expect(catalog.map(entry => entry.name)).toEqual(['layered', 'custom']);
    expect(catalog.filter(entry => entry.isDefault).map(entry => entry.name)).toEqual(['custom']);
    expect(JSON.parse(JSON.stringify(catalog))).toEqual(catalog);
    expect(catalog.every(entry => !('layout' in entry))).toBe(true);
  });

  it('直接发布为内置分层路由默认值，同时保留正交支持默认值', () => {
    const layered = createFlowLayoutCatalog().find(entry => entry.name === 'layered');

    expect(layered?.defaults).toEqual({
      direction: 'right',
      nodeGap: 48,
      rankGap: 48,
      placementGap: { horizontal: 48, vertical: 32 },
      routing: { kind: 'straight', orthogonalCornerRadius: 8 },
    });
  });
});

describe('Flow Layout 能力预检', () => {
  it('需要复合范围支持，但从不支持 Layout 的组端点', () => {
    const source = FlowDiagramSchema.parse({
      namespace: 'diagram',
      type: 'flow',
      entities: [{ id: 'entity', text: 'Entity' }],
      groups: [],
      layouts: [{ kind: 'linear' as const, id: 'layout', direction: 'right', children: ['entity'] }],
      children: ['layout'],
    });
    const canonical = resolveFlowDiagram(source, {
      theme: DEFAULT_CANONICAL_THEME,
      flowThemeDefinitions: resolveFlowThemeRegistry(),
    });

    expect(() => assertFlowLayoutCapabilities(customDefinition(), canonical)).toThrowError(
      expect.objectContaining({ details: expect.objectContaining({ missingCapabilities: ['compoundScopes'] }) }),
    );
  });

  it('导出复合、端点、交叉 Group、循环、自环、并行、标签、方向和路由需求', () => {
    const source = parseTestFlowDiagram({
      namespace: 'diagram',
      type: 'flow',
      routing: { kind: 'orthogonal', cornerRadius: 4 },
      entities: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
      ],
      groups: [
        { id: 'left', children: ['a'] },
        { id: 'right', children: ['b'] },
      ],
      layouts: [],
      children: ['left', 'right'],
      relations: [
        { source: 'left', target: 'right' },
        { source: 'a', target: 'b', label: 'cross' },
        { source: 'a', target: 'b' },
        { source: 'b', target: 'a' },
        { source: 'a', target: 'a' },
        { source: 'a', target: 'b', direction: 'both' },
      ],
    });
    const canonical = resolveFlowDiagram(source, {
      theme: DEFAULT_CANONICAL_THEME,
      flowThemeDefinitions: resolveFlowThemeRegistry(),
    });

    try {
      assertFlowLayoutCapabilities(customDefinition(), canonical);

      expect.unreachable('Expected unsupported capability failure');
    } catch (error) {
      if (!(error instanceof RetikzDiagramError)) throw error;

      expect(error.code).toBe(RetikzDiagramErrorCode.FlowLayoutCapabilityUnsupported);
      expect(error.details).toMatchObject({
        definition: 'custom',
        missingCapabilities: expect.arrayContaining([
          'compoundScopes',
          'groupEndpoints',
          'crossScopeRelations',
          'cycles',
          'selfLoops',
          'parallelRelations',
          'relationLabels',
          'direction:both',
          'routing:orthogonal',
        ]),
      });
    }
  });
});

it('注册时拒绝空白布局名和空白说明', () => {
  expect(() => createFlowLayoutCatalog({ flowLayouts: [customDefinition('  ')] })).toThrowError(
    expect.objectContaining({ code: 'DIAGRAM_PROVIDER_DEFINITION_INVALID' }),
  );
  expect(() => createFlowLayoutCatalog({ flowLayouts: [customDefinition('  ')] })).toThrow(RetikzError);
  expect(() => createFlowLayoutCatalog({ flowLayouts: [{ ...customDefinition(), description: '  ' }] })).toThrow(
    /non-blank/i,
  );
});
it('不同的合法端点对即使包含 NUL 也不被判为平行边', () => {
  const ids = ['a', 'b\u0000c', 'a\u0000b', 'c'];
  const source = FlowDiagramSchema.parse({
    namespace: 'diagram',
    type: 'flow',
    entities: ids.map(id => ({ id, text: id })),
    children: ids,
    relations: [
      { source: ids[0], target: ids[1] },
      { source: ids[2], target: ids[3] },
    ],
  });
  const diagram = resolveFlowDiagram(source, {
    theme: DEFAULT_CANONICAL_THEME,
    flowThemeDefinitions: resolveFlowThemeRegistry(),
  });
  expect(() => assertFlowLayoutCapabilities(customDefinition(), diagram)).not.toThrow();
});
