import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider, IRChild } from '@retikz/core';
import { mergeDefinedProperties } from '@retikz/foundation';
import { flexLayoutProvider, gridLayoutProvider } from '@retikz/layout';

import { surfaceProvider } from '../presentation';
import { blockFieldShapeProvider } from './field-shape';
import { compileBlock } from './pipeline';
import { BlockPartSchema } from './schema';
import type { BlockPart, BlockTextOptions, IRBlock } from './schema';

/** 递归移除文本配置及其嵌套样式、字体和布局对象中值为 `undefined` 的字段 */
const sparseText = <TText extends BlockTextOptions>(input: TText): TText => {
  const text = mergeDefinedProperties([input]) as TText;
  if (text.style) {
    text.style = mergeDefinedProperties([text.style]);
    if (text.style.font) text.style.font = mergeDefinedProperties([text.style.font]);
  }
  if (text.layout) text.layout = mergeDefinedProperties([text.layout]);

  return text;
};

/**
 * 为 Block 结构部件补齐 `namespace: 'standard'`，并移除顶层及嵌套文本配置中值为 `undefined` 的可选字段，产出可序列化的 IR 节点
 * @param part 不含命名空间的 Block 结构部件配置
 * @returns 带 `'standard'` 命名空间的规范化 Block IR 对象
 */
export const createBlock = (part: BlockPart<IRChild>): IRBlock => {
  // 嵌套复合组件的公开输入必须可序列化为 JSON，显式传入 undefined 与省略可选字段等价
  const source = mergeDefinedProperties<BlockPart<IRChild>>([part]) as BlockPart<IRChild>;
  if (source.type === 'blockTitle' || source.type === 'blockDescription')
    return { ...sparseText(source), namespace: 'standard' };

  if (source.type === 'blockField') {
    if (typeof source.label === 'object') source.label = sparseText(source.label);
    if (typeof source.value === 'object') source.value = sparseText(source.value);
  }

  return { ...source, namespace: 'standard' };
};

/** 全部 Block 结构部件（外壳、头部、内容区、底部、分区、字段行、主标题与辅助说明）对应的 Core 复合组件定义列表 */
export const blockDefinitions = BlockPartSchema.options.map(schema =>
  defineComposite<'standard', IRBlock['type'], IRBlock>({
    namespace: 'standard',
    type: schema.shape.type.value,
    schema,
    compile: compileBlock,
  }),
);

/** Block 部件家族的 Core 依赖提供者列表，包含字段锚点形状提供者及全部 Block 复合组件提供者 */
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
