import type { JsonValue } from '@retikz/foundation';

import type { CompileOccurrenceLocator } from '../occurrence';
import type { CompositeDefinition } from './definition';

/**
 * layout-aware composite 返回的显式领域产物
 * @template TNamespace 产生该产物的复合组件命名空间
 * @template TType 产生该产物的复合组件类型标识
 * @template TValue 复合组件声明的 JSON 值类型
 */
export type CompositeArtifact<
  TNamespace extends string = string,
  TType extends string = string,
  TValue extends JsonValue = JsonValue,
> = Readonly<{
  /** 产物所属复合组件的注册命名空间 */
  namespace: TNamespace;
  /** 产物所属复合组件的注册类型 */
  type: TType;
  /** 产生该产物的最终编译出现位置 */
  occurrence: CompileOccurrenceLocator;
  /** 组件声明的领域结果 */
  value: TValue;
}>;

/**
 * 从 Core 组件定义推导携带注册键和领域值类型的产物
 * @description 产物值类型以 artifactSchema 的解析返回类型为准，未声明产物 schema 的定义不产生此类型
 * @template TDefinition 用于推导命名空间、类型标识与产物值的复合组件定义
 */
export type CompositeArtifactOf<TDefinition> =
  TDefinition extends Pick<
    CompositeDefinition<unknown, infer TNamespace, infer TType, JsonValue>,
    'namespace' | 'type' | 'artifactSchema'
  >
    ? CompositeArtifact<TNamespace, TType, ReturnType<TDefinition['artifactSchema']['parse']>>
    : never;
