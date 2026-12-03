import type { JsonValue } from '@retikz/foundation';

import type { CompileOccurrenceLocator } from '../occurrence';
import type { CompositeDefinition } from './definition';

/**
 * 复合组件在编译阶段产出的显式领域结果
 * @template TNamespace 产生该产物的复合组件命名空间，默认为 `string`
 * @template TType 产生该产物的复合组件类型标识，默认为 `string`
 * @template TValue 复合组件声明的 JSON 产物值类型，默认为 `JsonValue`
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
  /** 产生该产物的最终编译位置定位符 */
  occurrence: CompileOccurrenceLocator;
  /** 组件产出的领域数据 */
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
