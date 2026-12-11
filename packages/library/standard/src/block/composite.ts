import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider, IRChild } from '@retikz/core';
import { mergeDefinedProperties } from '@retikz/foundation';
import { flexLayoutProvider, gridLayoutProvider } from '@retikz/layout';

import { surfaceProvider } from '../presentation';
import { blockFieldShapeProvider } from './field-shape';
import { compileBlock } from './pipeline';
import { BlockPartSchema } from './schema';
import type { BlockPart, BlockTextOptions, IRBlock } from './schema';

const sparseText = <TText extends BlockTextOptions>(input: TText): TText => {
  const text = mergeDefinedProperties([input]) as TText;
  if (text.style) {
    text.style = mergeDefinedProperties([text.style]);
    if (text.style.font) text.style.font = mergeDefinedProperties([text.style.font]);
  }
  if (text.layout) text.layout = mergeDefinedProperties([text.layout]);

  return text;
};

/** 创建保留稀疏语义的持久化 Block Source */
export const createBlock = (part: BlockPart<IRChild>): IRBlock => {
  // 嵌套 composite 的公开输入必须为 JSON；显式 undefined 与省略可选字段等价
  const source = mergeDefinedProperties<BlockPart<IRChild>>([part]) as BlockPart<IRChild>;
  if (source.type === 'blockTitle' || source.type === 'blockDescription')
    return { ...sparseText(source), namespace: 'standard' };

  if (source.type === 'blockField') {
    if (typeof source.label === 'object') source.label = sparseText(source.label);
    if (typeof source.value === 'object') source.value = sparseText(source.value);
  }

  return { ...source, namespace: 'standard' };
};

/** 全部 Block 结构部件的 Core composite 注册定义 */
export const blockDefinitions = BlockPartSchema.options.map(schema =>
  defineComposite<'standard', IRBlock['type'], IRBlock>({
    namespace: 'standard',
    type: schema.shape.type.value,
    schema,
    compile: compileBlock,
  }),
);

/** Block 家族及其依赖布局与引用形状的按需依赖贡献列表 */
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
