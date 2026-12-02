import { RetikzDataError } from '../error';
import type {
  FieldSourcePathMap,
  FieldMeasurementTypeMap,
  FieldResolution,
  CanonicalFieldValue,
  FieldResolver,
} from './contract';
import { physicalFieldPathOf } from './field';
import type { IRDataModel } from './types';

/**
 * 在已解析的基础类型上叠加 resolveField：类型覆盖、per-field parser 收集和命中标记
 * @description 优先级为 resolveField.type > model/推断；parse 没有显式 type 且 model 也未声明时 fail-loud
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
