import type {
  CompositeCoreProviderKey,
  CompositeDefinition,
  CoreDependencyProvider,
  CoreProviderContribution,
} from '@retikz/core';
import { defineComposite } from '@retikz/core';

import type { GraphDefinitionOptions } from '../../contract';
import { RetikzGraphError, RetikzGraphErrorCode } from '../../errors';
import { createBaseGraphProviders } from '../../pipeline/base-providers';
import { blockProviderKey } from '../../pipeline/block';
import type { GraphDefinitionRegistries } from '../../providers';
import { resolveGraphRuntimeOptions } from '../../providers';
import { resolveCodeBlockTokens } from '../../resolve/theme';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';
import type { CodeBlockDefinition } from '../contract';
import { resolveCodeBlockSurface } from '../resolve';
import type { IRCodeBlock } from '../schemas';

/**
 * 为实体建立主题边界；领域内容留待边界内展开
 * @template TSource 代码块定义 schema 接受并展开的精确输入类型
 */
const createCodeBlockDefinition = <TSource extends IRCodeBlock>(
  definition: CodeBlockDefinition<TSource>,
  options: GraphDefinitionRegistries,
): CompositeDefinition<TSource> =>
  defineComposite({
    namespace: definition.namespace,
    type: definition.type,
    schema: definition.schema,
    compile: (source, context) => {
      const theme = context.withScope({ theme: source.theme }).theme;
      const codeBlockTokens = resolveCodeBlockTokens(theme, options.graphThemeDefinitions);
      const surface = resolveCodeBlockSurface(source);

      try {
        const block = {
          namespace: GRAPH_NAMESPACE,
          type: GraphType.Block,
          ...surface,
          children: [...definition.compose(source, { theme, codeBlockTokens })],
        };
        return {
          children: [source.theme === undefined ? block : context.createScope({ theme: source.theme }, [block])],
        };
      } catch (cause) {
        throw new RetikzGraphError({
          code: RetikzGraphErrorCode.ProviderDefinitionCallbackFailed,
          message: `Code block '${definition.namespace}.${definition.type}' composition failed.`,
          details: {
            capability: 'code-block-compose',
            key: `${definition.namespace}.${definition.type}`,
            nodeId: source.id,
          },
          cause,
        });
      }
    },
  });

/** 同一 definition 的 maker identity 跨 contribution 保持一致，不承载实体注册或编译结果 */
const makers = new WeakMap<object, CoreDependencyProvider<GraphDefinitionOptions>['makeDefinition']>();

/**
 * 创建代码实体及其完整下层依赖的 Core contribution
 * @template TSource Definition 拥有的领域 Source
 * @param definition 已定义的代码实体，重复使用同一个对象保持 provider identity
 * @param options Graph 定义与主题选项
 * @returns 包含实体根与 Block 下层依赖的贡献；宿主装配时检测冲突
 */
export const createCodeBlockContribution = <TSource extends IRCodeBlock>(
  definition: CodeBlockDefinition<TSource>,
  options: GraphDefinitionOptions = {},
): CoreProviderContribution => {
  const key: CompositeCoreProviderKey = {
    capability: 'composite',
    namespace: definition.namespace,
    type: definition.type,
  };
  let makeDefinition = makers.get(definition);
  if (makeDefinition === undefined) {
    makeDefinition = contributions => createCodeBlockDefinition(definition, resolveGraphRuntimeOptions(contributions));
    makers.set(definition, makeDefinition);
  }
  return {
    roots: [key],
    providers: [
      { key, dependencies: [blockProviderKey], params: options, makeDefinition },
      ...createBaseGraphProviders(options),
    ],
  };
};
