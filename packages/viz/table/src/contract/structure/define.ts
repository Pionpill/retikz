import type { IRTableStructureOperation } from '../../schemas';
import type { TableStructureDefinition } from './types';

/**
 * 定义表格结构能力并保留结构操作类型推断
 *
 * @template TStructure 经 `schema` 校验后传入 `build` 的结构操作类型
 * @param definition 表格结构定义
 * @returns 原样返回的表格结构定义
 */
export const defineTableStructure = <TStructure extends IRTableStructureOperation>(
  definition: TableStructureDefinition<TStructure>,
): TableStructureDefinition<TStructure> => definition;
