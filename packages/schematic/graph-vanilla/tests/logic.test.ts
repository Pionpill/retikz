import {
  defineEntityRole,
  defineRelationRole,
  entityProviderKey,
  graphProviderKey,
  GraphSchema,
  groupProviderKey,
  relationProviderKey,
} from '@retikz/graph';
import { block, blockSection, blockHeader, blockTitle } from '@retikz/standard-vanilla/block';
import type { InputEmbed, InputEmbedAdapter, InputEmbedContext } from '@retikz/vanilla';
import { embed, normalizeScene, compileToScene } from '@retikz/vanilla';
import { describe, expect, it } from 'vitest';

import type { InputGraph, InputGroup } from '../src';
import {
  entity,
  entityInputEmbedAdapter,
  graph,
  graphInputEmbedAdapter,
  group,
  groupInputEmbedAdapter,
  normalizeGraph,
  normalizeGroup,
  normalizeRelation,
  relation,
  relationInputEmbedAdapter,
} from '../src';

const definitionOptionKeys = [
  'entityRoles',
  'entityKinds',
  'entityPredicates',
  'relationRoles',
  'relationKinds',
  'relationPredicates',
  'graphThemeDefinitions',
] as const;

const contextOf = (id: string, kind: string): InputEmbedContext => ({
  id,
  kind,
  identityPath: [id],
});

const lower = <TProps>(spec: InputEmbed<TProps>, adapter: InputEmbedAdapter<TProps>) =>
  adapter.lower(spec.props, contextOf(spec.id ?? '__test-embed', spec.adapter.kind));
describe('@retikz/graph-vanilla 封装边界', () => {
  it('Way 的段标签在作者入口报出实际 route 位置，不丢弃或移动标签', () => {
    expect(() =>
      normalizeRelation({
        type: 'relation',
        role: 'association',
        source: 'a',
        target: 'b',
        way: ['a', { label: 'bad' }, 'b'],
      }),
    ).toThrow(/route\[1\].label/);
  });

  it('已知嵌套 Graph 结构的无效 children 在父入口按作者路径报告，外部 composite 不透明', () => {
    const source = {
      namespace: 'graph',
      type: 'graph',
      children: [{ namespace: 'graph', type: 'group', children: 42 }],
    };
    const result = GraphSchema.safeParse(source);
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues.map(issue => issue.path)).toContainEqual(['children', 0, 'children']);
    expect(
      GraphSchema.safeParse({ ...source, children: [{ namespace: 'external', type: 'opaque', children: 42 }] }).success,
    ).toBe(true);
  });
  it('非连续语义槽及独立 Header 的绑定保留原始路径和值', () => {
    const a = { value: 'a' },
      b = { value: 'b' };
    const prepared = (value: object) =>
      embed({
        props: {},
        adapter: {
          kind: 'fixture.prepared',
          lower: () => ({
            node: { namespace: 'fixture', type: 'prepared' },
            runtimeInputs: [{ path: [], input: value }],
            providerDependencies: { roots: [], providers: [] },
          }),
        },
      });
    const result = normalizeScene({
      type: 'scene',
      children: [
        block({
          children: [
            blockHeader({ children: [blockTitle({ text: 'header' })], suffix: prepared(a) }),
            blockSection({ children: [{ namespace: 'fixture', type: 'plain' }, prepared(b)] }),
          ],
        }),
        blockHeader({ suffix: prepared(b) }),
      ],
    });
    expect(result.runtimeInputs?.map(binding => binding.path)).toEqual([
      ['children', 0, 'children', 0, 'suffix'],
      ['children', 0, 'children', 1, 'children', 1],
      ['children', 1, 'suffix'],
    ]);
    expect(result.ir.children[0]).toMatchObject({
      children: [
        { suffix: { namespace: 'fixture', type: 'prepared' } },
        {
          children: [
            { namespace: 'fixture', type: 'plain' },
            { namespace: 'fixture', type: 'prepared' },
          ],
        },
      ],
    });
    expect(result.runtimeInputs?.[0].input).toBe(a);
    expect(result.runtimeInputs?.[1].input).toBe(b);
  });

  it('独立 Block 为裸 Group 子项提供可解析的完整定义', () => {
    expect(() =>
      compileToScene({ type: 'scene', children: [block({ children: [group({ children: [] })] })] }),
    ).not.toThrow();
  });

  it('为每个 Graph 语义组合导出一个适配器和构建器', async () => {
    const graphVanilla = await import('../src');

    expect(graphVanilla.graphInputEmbedAdapter).toBeDefined();
    expect(graphVanilla).not.toHaveProperty('blockInputEmbedAdapter');
    expect(graphVanilla).not.toHaveProperty('blockHeaderInputEmbedAdapter');
    expect(graphVanilla).not.toHaveProperty('blockSectionInputEmbedAdapter');
    expect(graphVanilla).not.toHaveProperty('blockRowInputEmbedAdapter');
    expect(graphVanilla.entityInputEmbedAdapter).toBeDefined();
    expect(graphVanilla.groupInputEmbedAdapter).toBeDefined();
    expect(graphVanilla.relationInputEmbedAdapter).toBeDefined();
    expect(graphVanilla.graph).toBeTypeOf('function');
    expect(graphVanilla).not.toHaveProperty('block');
    expect(graphVanilla).not.toHaveProperty('blockHeader');
    expect(graphVanilla).not.toHaveProperty('blockSection');
    expect(graphVanilla).not.toHaveProperty('blockRow');
    expect(graphVanilla.entity).toBeTypeOf('function');
    expect(graphVanilla.group).toBeTypeOf('function');
    expect(graphVanilla.relation).toBeTypeOf('function');
    expect(graphVanilla.normalizeGraph).toBeTypeOf('function');
    expect(graphVanilla).not.toHaveProperty('normalizeBlock');
    expect(graphVanilla).not.toHaveProperty('normalizeBlockHeader');
    expect(graphVanilla).not.toHaveProperty('normalizeBlockSection');
    expect(graphVanilla).not.toHaveProperty('normalizeBlockRow');
    expect(graphVanilla.normalizeGroup).toBeTypeOf('function');
  });
});
describe('normalizeGroup', () => {
  it('保留 Group 表示并标准化并置的 Entity / Relation Source', () => {
    const input: InputGroup = {
      id: 'runtime',
      caption: { title: { text: 'Runtime' } },
      labels: [{ text: 'internal', position: { side: 'left', fraction: 0.25 } }],
      children: [
        { type: 'entity', role: 'participant', position: [0, 0] },
        {
          type: 'relation',
          role: 'dependency',
          source: { id: 'a' },
          target: { id: 'b' },
        },
      ],
    };

    expect(normalizeGroup(input)).toEqual({
      namespace: 'graph',
      type: 'group',
      ...input,
      children: [
        { namespace: 'graph', type: 'entity', role: 'participant', position: [0, 0] },
        {
          namespace: 'graph',
          type: 'relation',
          role: 'dependency',
          source: { id: 'a' },
          target: { id: 'b' },
        },
      ],
    });
  });
});
describe('normalizeGraph', () => {
  it('忽略不存在的子元素，同时保留显式的空数组', () => {
    expect(normalizeGraph({})).toEqual({ namespace: 'graph', type: 'graph' });
    expect(normalizeGraph({ children: [] })).toEqual({
      namespace: 'graph',
      type: 'graph',
      children: [],
    });
  });

  it('直接在 Graph 上保留完整的编写 Scope 曲面', () => {
    const input: InputGraph = {
      id: 'architecture',
      theme: { mode: 'dark' as const },
      graphRules: [
        {
          type: 'entity' as const,
          selector: { role: 'participant' },
          style: { fill: '#eef6ff' },
        },
      ],
      localNamespace: true,
      transforms: [{ kind: 'translate' as const, x: 10, y: 20 }],
      position: { kind: 'anchor', target: [30, 40], selfAnchor: 'center' },
      zIndex: 2,
      clip: { kind: 'rect' as const, params: { x: 0, y: 0, width: 220, height: 120 } },
      boundingShape: 'circle',
      animations: [],
      meta: { source: 'architecture-catalog' },
      defaults: {
        style: { fill: 'lightblue', opacity: { overall: 0.8 } },
        reset: ['path' as const],
        node: { style: { fill: 'white' }, label: { font: { size: 10 } } },
        path: { style: { stroke: 'green' }, label: { font: { size: 10 } }, arrow: { shape: 'stealth', scale: 1.5 } },
      },
    };

    expect(normalizeGraph(input)).toEqual({
      namespace: 'graph',
      type: 'graph',
      ...input,
    });
  });

  it('保持 defaultGraph 和 graphRules 与直接 Source IR 相同', () => {
    const input: InputGraph = {
      id: 'parity',
      defaultGraph: {
        entity: { style: { fill: '#111111' }, layout: { textAlign: 'middle' } },
        relation: { style: { stroke: '#222222' } },
      },
      graphRules: [{ type: 'entity', selector: { role: 'activity' }, style: { fill: '#ff0000' } }],
      children: [
        { type: 'entity', id: 'source', role: 'activity', position: [0, 0], text: 'Source' },
        { type: 'entity', id: 'target', role: 'resource', position: [100, 0], text: 'Target' },
        {
          type: 'relation',
          role: 'dependency',
          source: { id: 'source' },
          target: { id: 'target' },
        },
      ],
    };

    expect(GraphSchema.parse(normalizeGraph(input))).toEqual(
      GraphSchema.parse({
        namespace: 'graph',
        type: 'graph',
        ...input,
        children: input.children?.map(child => ({ namespace: 'graph', ...child })),
      }),
    );
  });

  it('仅标准化 Entity、Relation 和 Way 编写糖', () => {
    expect(
      normalizeGraph({
        children: [
          { type: 'entity', role: 'participant', text: '', style: { dashed: true } },
          {
            type: 'relation',
            source: { id: 'service' },
            target: { id: 'database' },
            role: 'dependency',
            kind: 'domain.dependency',
            style: { dashPattern: [6, 2] },
            labels: [{ text: 'reads', textColor: '#dc2626', font: { weight: 'bold' }, opacity: 0.5 }],
            way: ['service', { id: 'database' }],
          },
          { type: 'node', position: [0, 120], text: 'Legend' },
        ],
      }),
    ).toEqual({
      namespace: 'graph',
      type: 'graph',
      children: [
        {
          namespace: 'graph',
          type: 'entity',
          role: 'participant',
          text: '',
          style: { dashed: true },
        },
        {
          namespace: 'graph',
          type: 'relation',
          source: { id: 'service' },
          target: { id: 'database' },
          role: 'dependency',
          kind: 'domain.dependency',
          labels: [{ text: 'reads', textColor: '#dc2626', font: { weight: 'bold' }, opacity: 0.5 }],
          route: [
            { type: 'step', kind: 'move', to: { id: 'service' } },
            { type: 'step', kind: 'line', to: { id: 'database' } },
          ],
          style: { dashPattern: [6, 2] },
        },
        { type: 'node', position: [0, 120], text: 'Legend' },
      ],
    });
  });
});
describe('Graph Vanilla 嵌入适配器', () => {
  it('对 Entity 嵌入和 Source 身份使用一个显式 Graph id', () => {
    const contribution = lower(
      entity({ id: 'client', role: 'participant', position: [0, 0], text: 'Client' }),
      entityInputEmbedAdapter,
    );

    expect(contribution.node).toEqual({
      namespace: 'graph',
      type: 'entity',
      id: 'client',
      role: 'participant',
      position: [0, 0],
      text: 'Client',
    });
  });

  it('将匿名 Entity 保留在 Graph Source 命名空间之外', () => {
    const contribution = lower(
      entity({ role: 'event', position: [0, 0], text: 'Anonymous event' }),
      entityInputEmbedAdapter,
    );

    expect(contribution.node).toEqual({
      namespace: 'graph',
      type: 'entity',
      role: 'event',
      position: [0, 0],
      text: 'Anonymous event',
    });
  });

  it('将每个组合的嵌入身份与可选的编写身份分开', () => {
    const graphContribution = lower(graph({}), graphInputEmbedAdapter);
    const entityContribution = lower(
      entity({ role: 'participant', status: 'success', position: [0, 0] }),
      entityInputEmbedAdapter,
    );
    const relationContribution = lower(
      relation({
        source: { id: 'source' },
        target: { id: 'target' },
        role: 'association',
        status: 'warning',
      }),
      relationInputEmbedAdapter,
    );
    const groupContribution = lower(group({}), groupInputEmbedAdapter);

    expect(graphContribution.node).toEqual({ namespace: 'graph', type: 'graph' });
    expect(entityContribution.node).toEqual({
      namespace: 'graph',
      type: 'entity',
      role: 'participant',
      status: 'success',
      position: [0, 0],
    });
    expect(relationContribution.node).toEqual({
      namespace: 'graph',
      type: 'relation',
      source: { id: 'source' },
      target: { id: 'target' },
      role: 'association',
      status: 'warning',
    });
    expect(groupContribution.node).toEqual({ namespace: 'graph', type: 'group' });
    expect(graphContribution.node).not.toHaveProperty('id');
    expect(entityContribution.node).not.toHaveProperty('id');
    expect(relationContribution.node).not.toHaveProperty('id');
    expect(groupContribution.node).not.toHaveProperty('id');
  });

  it('标准化 Relation 方式，同时保留完整的 Core NodeTargets', () => {
    const contribution = lower(
      relation({
        source: {
          id: 'source',
          anchor: { side: 'right', fraction: 0.5 },
          offset: [2, -1],
          boundary: 'shape',
        },
        target: { id: 'target', anchor: 'west' },
        role: 'dependency',
        way: ['source', { id: 'target' }],
      }),
      relationInputEmbedAdapter,
    );

    expect(contribution.node).toEqual({
      namespace: 'graph',
      type: 'relation',
      source: {
        id: 'source',
        anchor: { side: 'right', fraction: 0.5 },
        offset: [2, -1],
        boundary: 'shape',
      },
      target: { id: 'target', anchor: 'west' },
      role: 'dependency',
      route: [
        { type: 'step', kind: 'move', to: { id: 'source' } },
        { type: 'step', kind: 'line', to: { id: 'target' } },
      ],
    });
  });

  it('将字符串 Relation 端点标准化为 Core NodeTargets', () => {
    expect(
      normalizeRelation({
        type: 'relation',
        source: 'source',
        target: 'target',
        role: 'flow',
      }),
    ).toEqual({
      namespace: 'graph',
      type: 'relation',
      source: { id: 'source' },
      target: { id: 'target' },
      role: 'flow',
    });
  });

  it('标准化任意嵌套嵌入，无需添加面板 Scope', () => {
    const normalized = normalizeScene({
      type: 'scene',
      children: [
        graph({
          transforms: [{ kind: 'translate', x: 12, y: 8 }],
          children: [
            { type: 'node', id: 'source', position: [0, 0] },
            {
              type: 'scope',
              children: [
                entity({
                  role: 'participant',
                  position: [80, 0],
                }),
              ],
            },
            graph({
              children: [{ type: 'node', id: 'target', position: [160, 0] }],
            }),
          ],
        }),
      ],
    });

    expect(normalized.ir.children).toEqual([
      {
        namespace: 'graph',
        type: 'graph',
        transforms: [{ kind: 'translate', x: 12, y: 8 }],
        children: [
          { type: 'node', id: 'source', position: [0, 0] },
          {
            type: 'scope',
            children: [
              {
                namespace: 'graph',
                type: 'entity',
                role: 'participant',
                position: [80, 0],
              },
            ],
          },
          {
            namespace: 'graph',
            type: 'graph',
            children: [{ type: 'node', id: 'target', position: [160, 0] }],
          },
        ],
      },
    ]);
  });

  it('贡献基于匹配语义组合的提供者闭包', () => {
    const graphContribution = lower(graph({}), graphInputEmbedAdapter);
    const entityContribution = lower(entity({ role: 'participant', position: [0, 0] }), entityInputEmbedAdapter);
    const relationContribution = lower(
      relation({
        source: { id: 'source' },
        target: { id: 'target' },
        role: 'association',
      }),
      relationInputEmbedAdapter,
    );
    const groupContribution = lower(group({}), groupInputEmbedAdapter);

    expect(graphContribution.providerDependencies.roots).toEqual([graphProviderKey]);
    expect(entityContribution.providerDependencies.roots).toEqual([entityProviderKey]);
    expect(relationContribution.providerDependencies.roots).toEqual([relationProviderKey]);
    expect(groupContribution.providerDependencies.roots).toEqual([groupProviderKey]);
    expect(graphContribution.providerDependencies.providers.map(provider => provider.key)).toEqual(
      expect.arrayContaining([graphProviderKey, groupProviderKey, entityProviderKey, relationProviderKey]),
    );
    expect(groupContribution.providerDependencies.providers.map(provider => provider.key)).toEqual(
      expect.arrayContaining([groupProviderKey, entityProviderKey, relationProviderKey]),
    );
    expect(entityContribution.providerDependencies.providers.map(provider => provider.key)).toHaveLength(3);
    expect(relationContribution.providerDependencies.providers.map(provider => provider.key)).toHaveLength(5);
  });

  it('将 Graph 定义保留在 Source IR 之外，并使用内置定义编译独立成员', () => {
    const entityRole = defineEntityRole({
      role: 'custom-entity',
      description: 'Custom Entity role',
      shape: 'rectangle',
      padding: 4,
    });
    const relationRole = defineRelationRole({
      role: 'custom-relation',
      description: 'Custom Relation role',
      defaultDirection: 'none',
      allowedDirections: ['none'],
      directions: { none: { sourceMarker: false, targetMarker: false, dashPattern: false } },
    });
    const options = {
      entityRoles: [entityRole],
      entityKinds: [],
      entityPredicates: [],
      relationRoles: [relationRole],
      relationKinds: [],
      relationPredicates: [],
      graphThemeDefinitions: [],
    } as const;
    const graphContribution = lower(
      graph({
        ...options,
        children: [
          { type: 'entity', id: 'graph-source', role: 'custom-entity', position: [0, 0] },
          { type: 'entity', id: 'graph-target', role: 'custom-entity', position: [100, 0] },
          {
            type: 'relation',
            source: { id: 'graph-source' },
            target: { id: 'graph-target' },
            role: 'custom-relation',
          },
        ],
      }),
      graphInputEmbedAdapter,
    );
    const entityContribution = lower(
      entity({
        role: 'participant',
        position: [0, 100],
      }),
      entityInputEmbedAdapter,
    );
    const relationContribution = lower(
      relation({
        source: { id: 'direct-source' },
        target: { id: 'direct-target' },
        role: 'association',
      }),
      relationInputEmbedAdapter,
    );

    for (const contribution of [graphContribution, entityContribution, relationContribution]) {
      for (const key of definitionOptionKeys) expect(contribution.node).not.toHaveProperty(key);
    }

    expect(() =>
      compileToScene(
        {
          type: 'scene',
          children: [
            { type: 'node', id: 'direct-source', position: [0, 200] },
            { type: 'node', id: 'direct-target', position: [100, 200] },
            graph({
              ...options,
              children: [
                { type: 'entity', id: 'compiled-source', role: 'custom-entity', position: [0, 0] },
                { type: 'entity', id: 'compiled-target', role: 'custom-entity', position: [100, 0] },
                {
                  type: 'relation',
                  source: { id: 'compiled-source' },
                  target: { id: 'compiled-target' },
                  role: 'custom-relation',
                },
              ],
            }),
            entity({
              role: 'participant',
              position: [0, 100],
            }),
            relation({
              source: { id: 'direct-source' },
              target: { id: 'direct-target' },
              role: 'association',
            }),
          ],
        },
        { compile: { padding: 0 } },
      ),
    ).not.toThrow();
  });
});
