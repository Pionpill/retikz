import { RetikzDataError } from '../error';
import type {
  FieldSourcePathMap,
  FieldMeasurementTypeMap,
  FieldResolution,
  CanonicalFieldValue,
  FieldResolver,
} from './contract';
import { physicalFieldPathOf } from './field';
import type { IRDataModel } from './schema';

/**
 * 在基础字段类型映射上叠加自定义字段解析器，收集类型覆盖与逐字段解析函数
 * @description 类型优先级为 `resolveField` 返回的 `type` > 模型声明 / 自动推断；未传 `resolveField` 时直接返回原 `baseTypes`
 * @param baseTypes 已解析的基础字段类型映射
 * @param userSourceFields 当前被引用的逻辑字段名集合
 * @param model 可选数据模型声明，用于向解析器传递已声明类型并校验 `parse` 前提
 * @param dataReference 当前数据集名称
 * @param fieldMap 可选逻辑字段名到物理路径的映射
 * @param resolveField 可选自定义字段解析回调
 * @returns 合并后的类型映射、逐字段解析函数表，以及是否命中过解析器的标记
 * @throws {RetikzDataError} 解析回调抛出异常，或返回 `parse` 时既未返回 `type` 也未在模型中声明 `type`
 */
export const applyFieldResolver = (
  baseTypes: FieldMeasurementTypeMap,
  userSourceFields: Set<string>,
  model: IRDataModel | undefined,
  dataReference: string,
  fieldMap: FieldSourcePathMap | undefined,
  resolveField: FieldResolver | undefined,
): {
  fieldTypeMap: FieldMeasurementTypeMap;
  parsers: Map<string, (raw: unknown) => CanonicalFieldValue>;
  resolverHit: boolean;
} => {
  const parsers = new Map<string, (raw: unknown) => CanonicalFieldValue>();
  if (resolveField === undefined) return { fieldTypeMap: baseTypes, parsers, resolverHit: false };

  const declaredType = new Map(
    (model ?? []).flatMap(field => (field.type !== undefined ? [[field.name, field.type] as const] : [])),
  );
  const fieldTypeMap: FieldMeasurementTypeMap = new Map(baseTypes);
  let resolverHit = false;

  for (const field of userSourceFields) {
    let resolution: FieldResolution | undefined;
    try {
      resolution = resolveField(field, {
        dataReference,
        physicalPath: physicalFieldPathOf(field, fieldMap),
        declaredType: declaredType.get(field),
      });
    } catch (cause) {
      if (cause instanceof RetikzDataError) throw cause;
      throw new RetikzDataError(`data: field resolver failed for "${field}"`, { cause, path: field });
    }
    if (resolution === undefined) continue;

    resolverHit = true;
    if (resolution.parse !== undefined && resolution.type === undefined && !declaredType.has(field)) {
      throw new RetikzDataError(
        `data: resolveField parse for "${field}" needs a type (declare it in data.model or return type from the resolver)`,
      );
    }

    if (resolution.type !== undefined) fieldTypeMap.set(field, resolution.type);
    if (resolution.parse !== undefined) parsers.set(field, resolution.parse);
  }

  return { fieldTypeMap, parsers, resolverHit };
};
