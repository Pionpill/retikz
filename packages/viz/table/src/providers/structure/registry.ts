import { ZodLiteral, ZodObject } from 'zod';

import type { AnyTableStructureDefinition } from '../../contract';
import { RetikzTableError } from '../../error';
import { RESERVED_TABLE_STRUCTURE_KINDS } from '../../schemas';
import { BUILTIN_TABLE_STRUCTURES } from './definitions';

/**
 * 从结构定义的 schema 中提取唯一的 `kind` 字面量键
 *
 * @param definition 表格结构定义
 * @returns 非空的结构类型名称
 * @throws {RetikzTableError} 当 schema 不是包含非空字面量 `kind` 的对象 schema 时抛出
 */
export const extractTableStructureKind = (definition: AnyTableStructureDefinition): string => {
  if (!(definition.schema instanceof ZodObject)) {
    throw new RetikzTableError('table: structure definition schema must be a ZodObject with a literal kind');
  }

  const kindSchema = definition.schema.shape.kind;
  if (!(kindSchema instanceof ZodLiteral) || typeof kindSchema.value !== 'string' || kindSchema.value.length === 0) {
    throw new RetikzTableError('table: structure definition schema.kind must be a non-empty string literal');
  }

  return kindSchema.value;
};

const BUILTIN_STRUCTURE_KINDS = new Set(BUILTIN_TABLE_STRUCTURES.map(extractTableStructureKind));

/**
 * 合并内置与自定义表格结构定义并构建只读注册表
 *
 * @param custom 可选的自定义表格结构定义列表
 * @returns 按结构类型名索引的只读注册表
 * @throws {RetikzTableError} 当自定义定义与内置名、保留名冲突或存在重复注册时抛出
 */
export const resolveTableStructureRegistry = (
  custom?: ReadonlyArray<AnyTableStructureDefinition>,
): ReadonlyMap<string, AnyTableStructureDefinition> => {
  const registry = new Map<string, AnyTableStructureDefinition>();

  for (const definition of BUILTIN_TABLE_STRUCTURES) {
    const kind = extractTableStructureKind(definition);
    if (registry.has(kind)) throw new RetikzTableError(`table: duplicate built-in structure registration: "${kind}"`);
    registry.set(kind, definition);
  }

  for (const definition of custom ?? []) {
    const kind = extractTableStructureKind(definition);
    if (BUILTIN_STRUCTURE_KINDS.has(kind)) {
      throw new RetikzTableError(`table: structure kind "${kind}" conflicts with a built-in definition`);
    }

    if ((RESERVED_TABLE_STRUCTURE_KINDS as ReadonlyArray<string>).includes(kind)) {
      throw new RetikzTableError(`table: structure kind "${kind}" is reserved for v0.1`);
    }

    if (registry.has(kind)) throw new RetikzTableError(`table: duplicate structure registration: "${kind}"`);

    registry.set(kind, definition);
  }

  return registry;
};

/**
 * 从注册表中查找指定类型的表格结构定义
 *
 * @param kind 表格结构类型名
 * @param registry 已解析的表格结构注册表
 * @returns 匹配的表格结构定义
 * @throws {RetikzTableError} 当指定结构类型未在注册表中注册时抛出
 */
export const requireTableStructureDefinition = (
  kind: string,
  registry: ReadonlyMap<string, AnyTableStructureDefinition>,
): AnyTableStructureDefinition => {
  const definition = registry.get(kind);
  if (definition !== undefined) return definition;
  throw new RetikzTableError(`table: structure "${kind}" is not registered; pass it via options.structureDefinitions`);
};
