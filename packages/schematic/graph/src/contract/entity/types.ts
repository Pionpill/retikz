import type { IRShapeValue, IRBoundary, IRBoxSpacing, IRBoxSize } from '@retikz/core';
import type { JsonObject } from '@retikz/foundation';
import type { ZodType } from 'zod';

/** 实体角色的语义说明与基础几何结构定义 */
export type EntityRoleDefinition = Readonly<{
  /** 全局唯一的实体角色标识 */
  role: string;
  /** 面向开发者与工具的语义说明 */
  description: string;
  /** 该角色采用的 Core Node 形状 */
  shape: IRShapeValue;
  /** 可选的节点边界定义 */
  boundary?: IRBoundary;
  /** 该角色的基础内边距 */
  padding: number | IRBoxSpacing;
  /** 可选的形状圆角半径 */
  cornerRadius?: number;
  /** 可选的节点最小尺寸 */
  minimumSize?: number | IRBoxSize;
}>;

/** 实体子类型的语义定义 */
export type EntityKindDefinition = Readonly<{
  /** 所属角色内唯一的子类型标识 */
  kind: string;
  /** 归属的实体角色标识 */
  role: string;
  /** 面向开发者与工具的语义说明 */
  description: string;
}>;

/**
 * 声明实体谓词时使用的强类型定义
 *
 * @template TSchema 校验谓词参数的 JSON 对象 Schema 类型
 */
export type InputEntityPredicateDefinition<TSchema extends ZodType<JsonObject>> = Readonly<{
  /** 全局唯一的谓词注册名称 */
  name: string;
  /** 归属的实体角色标识 */
  role: string;
  /** 限定适用的实体子类型列表；省略时适用于所属角色下的全部子类型 */
  kinds?: ReadonlyArray<string>;
  /** 面向开发者与工具的语义说明 */
  description: string;
  /** 校验谓词 JSON 参数的 Zod Schema */
  paramsSchema: TSchema;
}>;

/** 实体谓词注册表内部统一持有的擦除泛型定义 */
export type EntityPredicateDefinition = InputEntityPredicateDefinition<ZodType<JsonObject>>;
