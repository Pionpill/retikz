import { DEFAULT_CANONICAL_THEME, defineTheme, resolveCoreProviderDependencies } from '@retikz/core';
import * as Standard from '@retikz/standard/block';
import { describe, expect, it } from 'vitest';
import { literal, string } from 'zod';

import * as Graph from '../../src';
import { compileTestResult } from '../helpers/compilation';
import { primitivesOf } from './test-utils';

const schema = () => Standard.CodeBlockPropsSchema.safeExtend({ namespace: literal('test'), type: literal('service') });

const serviceDefinition = (resolveTokens?: Standard.CodeBlockDefinition<Standard.IRCodeBlock>['resolveTokens']) =>
  Standard.defineCodeBlock({
    namespace: 'test',
    type: 'service',
    schema: schema(),
    resolveTokens,
    compose: (source, context) => [
      Standard.blockTitle({ text: source.name, style: { textColor: context.codeBlockTokens.accentColor } }),
      Standard.blockSection({ id: 'logic', children: [{ type: 'node', position: [0, 0], text: 'Read source' }] }),
    ],
  });

describe('代码块贡献关闭', () => {
  it.each(['light', 'dark'] as const)('Standard 根据有效 %s 主题计算默认 token；稀疏覆盖不清空默认值', mode => {
    const definition = Standard.defineCodeBlock({
      namespace: 'test',
      type: 'service',
      schema: schema(),
      resolveTokens: () => ({ codeFontFamily: undefined, sectionBackground: { fill: '#abcdef' } }),
      compose: (_source, { theme, codeBlockTokens }) => {
        expect(theme.mode).toBe(mode);
        expect(codeBlockTokens).toEqual({
          textColor: 'currentColor',
          mutedTextColor: theme.colors.semantic.guide,
          accentColor: theme.colors.categorical[0],
          codeFontFamily: 'monospace',
          sectionBackground: { fill: '#abcdef' },
        });
        return [];
      },
    });
    const providers = resolveCoreProviderDependencies({
      contributions: [Standard.createCodeBlockContribution(definition)],
    });
    compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [{ namespace: 'test', type: 'service', name: 'Service', theme: { mode } }],
      },
      providers,
    );
  });
  it('作者 schema 只转换一次，compose 收到首次解析的结果', () => {
    const seen: Array<string> = [];
    const definition = Standard.defineCodeBlock({
      namespace: 'test',
      type: 'service',
      schema: schema().safeExtend({ name: string().transform(name => name + '!') }),
      compose: source => {
        seen.push(source.name);
        return [Standard.blockTitle({ text: source.name })];
      },
    });
    const providers = resolveCoreProviderDependencies({
      contributions: [Standard.createCodeBlockContribution(definition)],
    });
    compileTestResult(
      { version: 1, type: 'scene', children: [{ namespace: 'test', type: 'service', name: 'X' }] },
      providers,
    );
    expect(seen).toEqual(['X!']);
  });
  it('仅使用其公共贡献来编译自定义 Source 并保留根身份', () => {
    const definition = serviceDefinition();
    const contribution = Standard.createCodeBlockContribution(definition);
    const providers = resolveCoreProviderDependencies({
      contributions: [contribution, Standard.createCodeBlockContribution(definition)],
    });
    const source = schema().parse({
      namespace: 'test',
      type: 'service',
      name: 'Service',
      id: 'service',
      localNamespace: true,
    });
    const output = compileTestResult({ type: 'scene', version: 1, children: [source] }, providers);

    expect(JSON.stringify(output.scene)).toContain('Service');
    expect(JSON.stringify(output.scene)).toContain('Read source');
    expect(contribution.roots).toEqual([{ capability: 'composite', namespace: 'test', type: 'service' }]);
  });

  it('在编写内容之前解析本地名为 Core 的主题', () => {
    const definition = serviceDefinition(theme => ({ accentColor: theme.mode === 'dark' ? '#fedcba' : '#123456' }));
    const providers = resolveCoreProviderDependencies({
      contributions: [Standard.createCodeBlockContribution(definition)],
    });
    const source = schema().parse({
      namespace: 'test',
      type: 'service',
      name: 'Local',
      theme: { name: 'local', mode: 'dark' },
    });
    const output = compileTestResult(
      { type: 'scene', version: 1, children: [source] },
      { ...providers, themeDefinitions: [defineTheme({ name: 'local', resolve: () => ({}) })] },
    );

    expect(JSON.stringify(output.scene)).toContain('#fedcba');
  });

  it('诊断冲突的定义，而不是默默地替换它们', () => {
    expect(() =>
      resolveCoreProviderDependencies({
        contributions: [
          Standard.createCodeBlockContribution(serviceDefinition()),
          Standard.createCodeBlockContribution(serviceDefinition()),
        ],
      }),
    ).toThrow(/conflict/i);
  });

  it('包装组合失败，同时保留原始原因', () => {
    const cause = new Error('compose failed');
    const definition = Standard.defineCodeBlock({
      namespace: 'test',
      type: 'service',
      schema: schema(),
      compose: () => {
        throw cause;
      },
    });
    const providers = resolveCoreProviderDependencies({
      contributions: [Standard.createCodeBlockContribution(definition)],
    });

    expect(() =>
      compileTestResult(
        {
          type: 'scene',
          version: 1,
          children: [schema().parse({ namespace: 'test', type: 'service', name: 'Error' })],
        },
        providers,
      ),
    ).toThrow(expect.objectContaining({ cause: expect.objectContaining({ cause }) }));
  });
});

describe('代码块根和组合语义', () => {
  it('与手工编写的 Block 匹配，用于几何、变换、裁剪、默认值和标识', () => {
    const definition = serviceDefinition();
    const contribution = Standard.createCodeBlockContribution(definition);
    const providers = resolveCoreProviderDependencies({ contributions: [contribution] });
    const source = schema().parse({
      namespace: 'test',
      type: 'service',
      id: 'service',
      name: 'Service',
      localNamespace: true,
      size: { x: { kind: 'fixed', value: 260 } },
      transforms: [{ kind: 'translate', x: 15, y: 25 }],
      position: { kind: 'anchor', target: [100, 100], selfAnchor: 'center' },
      clip: { kind: 'rect', params: { x: 0, y: 0, width: 300, height: 160 } },
      meta: { file: 'service.ts' },
      defaults: { style: { opacity: 0.8 }, node: { style: { textColor: '#123456' } } },
    });
    const actual = compileTestResult({ type: 'scene', version: 1, children: [source] }, providers);
    const shell = {
      id: source.id,
      localNamespace: source.localNamespace,
      size: source.size,
      transforms: source.transforms,
      position: source.position,
      clip: source.clip,
      meta: source.meta,
      defaults: source.defaults,
    };
    const name = source.name;
    const block = Standard.block({
      ...shell,
      children: [
        Standard.blockTitle({ text: name, style: { textColor: DEFAULT_CANONICAL_THEME.colors.categorical[0] } }),
        Standard.blockSection({ id: 'logic', children: [{ type: 'node', position: [0, 0], text: 'Read source' }] }),
      ],
    });
    const expected = compileTestResult({ type: 'scene', version: 1, children: [block] }, providers);

    expect(actual.scene).toEqual(expected.scene);
    expect(primitivesOf(actual.scene.primitives).filter(item => item.id === 'service')).toHaveLength(1);
  });

  it('编译多个定义并连接显式成员而不生成 id', () => {
    const a = serviceDefinition();
    const otherSchema = Standard.CodeBlockPropsSchema.safeExtend({
      namespace: literal('other'),
      type: literal('service'),
    });
    const b = Standard.defineCodeBlock({
      namespace: 'other',
      type: 'service',
      schema: otherSchema,
      compose: source => [Standard.blockTitle({ text: source.name })],
    });
    const providers = resolveCoreProviderDependencies({
      contributions: [
        Standard.createCodeBlockContribution(a),
        Standard.createCodeBlockContribution(b),
        { roots: [Graph.relationProviderKey], providers: Graph.createGraphProviders() },
      ],
    });
    const output = compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [
          schema().parse({ namespace: 'test', type: 'service', name: 'A', id: 'a' }),
          otherSchema.parse({
            namespace: 'other',
            type: 'service',
            name: 'B',
            id: 'b',
            transforms: [{ kind: 'translate', x: 300, y: 0 }],
          }),
          Graph.createRelation({ role: 'dependency', source: { id: 'logic' }, target: { id: 'b' } }),
        ],
      },
      {
        ...providers,
        onWarn: warning => {
          throw new Error(warning.message);
        },
      },
    );

    expect(primitivesOf(output.scene.primitives)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'a' }),
        expect.objectContaining({ id: 'b' }),
        expect.objectContaining({ id: 'logic' }),
      ]),
    );
  });

  it('将 defaultGraph 传递给生成的后代，并将空的组合内容保留为一个 Block', () => {
    const definition = Standard.defineCodeBlock({
      namespace: 'test',
      type: 'service',
      schema: schema(),
      compose: () => [
        Graph.createGroup({
          defaultGraph: { entity: { style: { fill: '#fedcba' } } },
          children: [Graph.createEntity({ role: 'state', position: [0, 0], text: 'Child' })],
        }),
      ],
    });
    const providers = resolveCoreProviderDependencies({
      contributions: [
        Standard.createCodeBlockContribution(definition),
        { roots: [Graph.groupProviderKey], providers: Graph.createGraphProviders() },
      ],
    });
    const output = compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [
          schema().parse({
            namespace: 'test',
            type: 'service',
            name: 'Service',
          }),
        ],
      },
      providers,
    );

    expect(JSON.stringify(output.scene)).toContain('#fedcba');

    const empty = Standard.defineCodeBlock({ namespace: 'test', type: 'service', schema: schema(), compose: () => [] });
    const emptyProviders = resolveCoreProviderDependencies({
      contributions: [Standard.createCodeBlockContribution(empty)],
    });
    const emptyOutput = compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [schema().parse({ namespace: 'test', type: 'service', name: 'Empty', id: 'empty' })],
      },
      emptyProviders,
    );

    expect(primitivesOf(emptyOutput.scene.primitives).filter(item => item.id === 'empty')).toHaveLength(1);
  });
});
