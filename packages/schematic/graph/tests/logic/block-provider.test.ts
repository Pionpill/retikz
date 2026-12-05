import type { CoreDependencyProvider } from '@retikz/core';
import { CompositeBaseSchema, defineComposite, resolveCoreProviderDependencies } from '@retikz/core';
import { block, blockTitle, blockProviders } from '@retikz/standard/block';
import { describe, expect, it } from 'vitest';
import { literal } from 'zod';

import * as Graph from '../../src';
import { compileTestResult } from '../helpers/compilation';

describe('Block 提供者关闭', () => {
  it('Graph 消费 Standard 定义而不注册同名图式组件', () => {
    const result = resolveCoreProviderDependencies({
      contributions: [{ roots: [Graph.graphProviderKey], providers: Graph.createGraphProviders() }],
    });
    const keys = result.composites?.map(definition => definition.namespace + '.' + definition.type);
    expect(keys).toEqual(
      expect.arrayContaining([
        'standard.block',
        'standard.blockHeader',
        'standard.blockSection',
        'standard.blockField',
      ]),
    );
    expect(keys?.filter(key => key.startsWith('graph.block'))).toEqual([]);
  });

  it('通过 Core 提供者路径将自定义第 3 层复合下沉到 Block', () => {
    const definition = defineComposite({
      namespace: 'test',
      type: 'serviceBlock',
      schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('serviceBlock') }),
      compile: () => ({
        children: [
          block({
            children: [blockTitle({ text: 'Service' })],
          }),
        ],
      }),
    });
    const provider: CoreDependencyProvider = Object.freeze({
      key: Object.freeze({ capability: 'composite', namespace: 'test', type: 'serviceBlock' }),
      dependencies: Object.freeze(blockProviders.map(p => p.key)),
      makeDefinition: () => definition,
    });
    const definitions = resolveCoreProviderDependencies({
      contributions: [{ roots: [provider.key], providers: [provider, ...Graph.createGraphProviders()] }],
    });
    const output = compileTestResult(
      { type: 'scene', version: 1, children: [{ namespace: 'test', type: 'serviceBlock' }] },
      { ...definitions, padding: 0 },
    );

    expect(JSON.stringify(output.scene.primitives)).toContain('Service');
  });

  it('不导出 Cell 组合或已删除的内部区域运行时', () => {
    expect('BlockCellDefinition' in Graph).toBe(false);
    expect('BlockCellProviderKey' in Graph).toBe(false);
    expect('InternalBlockRegionProvider' in Graph).toBe(false);
    expect('BlockRegionSchema' in Graph).toBe(false);
  });
});
