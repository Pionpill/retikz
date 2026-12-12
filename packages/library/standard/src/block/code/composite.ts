import type {
  CompositeCoreProviderKey,
  CompositeDefinition,
  CoreDependencyProvider,
  CoreProviderContribution,
} from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { pathClipProvider } from '@retikz/extension';
import { mergeDefinedProperties } from '@retikz/foundation';
import { flexLayoutProvider, gridLayoutProvider } from '@retikz/layout';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../_shared/errors';
import { surfaceProvider } from '../../presentation';
import { blockProviders } from '../composite';
import { block } from '../factories';
import type { CodeBlockDefinition } from './contract';
import { resolveCodeBlockSurface } from './resolve';
import type { IRCodeBlock } from './schema';

/**
 * 将自定义代码块定义包装为 Core 复合组件定义
 * @description 编译时先依据节点上的 `theme` 解析当前作用域主题和视觉配置，再调用 `definition.compose` 生成内部子节点并用根 `block` 包裹。
 * 若组合过程抛出异常，统一包装为错误码为 `RetikzStandardErrorCode.AuthoringInvalid` 的 `RetikzStandardError`
 * @template TSource 代码块定义 `schema` 接受并展开的完整输入类型
 * @param definition 自定义代码块实体定义
 * @returns 可注册到 Core 编译器的复合组件定义
 */
const createCodeBlockDefinition = <TSource extends IRCodeBlock>(
  definition: CodeBlockDefinition<TSource>,
): CompositeDefinition<TSource> =>
  defineComposite({
    namespace: definition.namespace,
    type: definition.type,
    schema: definition.schema,
    compile: (source, context) => {
      const theme = context.withScope({ theme: source.theme }).theme;
      try {
        const codeBlockTokens = {
          textColor: 'currentColor' as const,
          mutedTextColor: theme.colors.semantic.guide,
          accentColor: theme.colors.categorical[0],
          codeFontFamily: 'monospace',
          ...mergeDefinedProperties([definition.resolveTokens?.(theme)]),
        };
        return {
          children: [
            block({
              ...resolveCodeBlockSurface(source),
              children: [...definition.compose(source, { theme, codeBlockTokens })],
            }),
          ],
        };
      } catch (cause) {
        throw new RetikzStandardError({
          code: RetikzStandardErrorCode.AuthoringInvalid,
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

/** 按定义对象实例缓存 provider 工厂函数，保证同一定义在多次创建贡献时保持相同的 provider 身份 */
const makers = new WeakMap<object, CoreDependencyProvider['makeDefinition']>();

/**
 * 为自定义代码块实体创建包含完整下层依赖的 Core 能力贡献
 * @description 返回的贡献中会一并声明该实体根组件以及其依赖的 Block 部件、表面、弹性布局、网格布局和路径裁剪提供者，
 * 供宿主装配管线按需注册并检测注册冲突
 * @template TSource 代码块定义接受的领域输入类型
 * @param definition 通过 `defineCodeBlock` 创建的代码块定义；重复传入同一对象实例可保持 provider 身份一致
 * @returns 可直接注册到 Core 编译器的能力贡献对象
 */
export const createCodeBlockContribution = <TSource extends IRCodeBlock>(
  definition: CodeBlockDefinition<TSource>,
): CoreProviderContribution => {
  const key: CompositeCoreProviderKey = {
    capability: 'composite',
    namespace: definition.namespace,
    type: definition.type,
  };
  let makeDefinition = makers.get(definition);
  if (makeDefinition === undefined) {
    makeDefinition = () => createCodeBlockDefinition(definition);
    makers.set(definition, makeDefinition);
  }
  return {
    roots: [key],
    providers: [
      { key, dependencies: blockProviders.map(provider => provider.key), makeDefinition },
      ...blockProviders,
      surfaceProvider,
      flexLayoutProvider,
      gridLayoutProvider,
      pathClipProvider,
    ],
  };
};
