import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';
import type { IRChild } from '@retikz/core';
import { mergeDefinedProperties } from '@retikz/foundation';
import { flexLayoutProvider, gridLayoutProvider } from '@retikz/layout';

import { surfaceProvider } from '../presentation';
import type { IRBlock, BlockPart } from './builders';
import { blockFieldShapeProvider } from './field-shape';
import { compileBlock } from './pipeline';
import { BlockPartSchema } from './schema';
import type { BlockTextOptions } from './structure';

function sparseText<T extends BlockTextOptions>(input: T): T {
  const text = mergeDefinedProperties([input]) as T;
  if (text.style) {
    text.style = mergeDefinedProperties([text.style]);
    if (text.style.font) text.style.font = mergeDefinedProperties([text.style.font]);
  }
  if (text.layout) text.layout = mergeDefinedProperties([text.layout]);
  return text;
}

export function createBlock(part: BlockPart<IRChild>): IRBlock {
  // 嵌套 composite 的公开输入必须为 JSON；显式 undefined 与省略可选字段等价。
  const source = mergeDefinedProperties<BlockPart<IRChild>>([part]) as BlockPart<IRChild>;
  if (source.type === 'blockTitle' || source.type === 'blockDescription')
    return { ...sparseText(source), namespace: 'standard' };
  if (source.type === 'blockField') {
    if (typeof source.label === 'object') source.label = sparseText(source.label);
    if (typeof source.value === 'object') source.value = sparseText(source.value);
  }
  return { ...source, namespace: 'standard' };
}
export const blockDefinitions = BlockPartSchema.options.map(schema =>
  defineComposite<'standard', IRBlock['type'], IRBlock>({
    namespace: 'standard',
    type: schema.shape.type.value,
    schema,
    compile: compileBlock,
  }),
);
export const blockProviders: Array<CoreDependencyProvider> = [
  blockFieldShapeProvider,
  ...blockDefinitions.map((definition): CoreDependencyProvider => ({
    key: { capability: 'composite', namespace: definition.namespace, type: definition.type },
    dependencies: [
      surfaceProvider.key,
      flexLayoutProvider.key,
      gridLayoutProvider.key,
      ...(definition.type === 'blockField' ? [blockFieldShapeProvider.key] : []),
    ],
    makeDefinition: () => definition,
  })),
];
