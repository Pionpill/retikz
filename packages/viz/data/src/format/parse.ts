import { RetikzDataError } from '../error';
import type { FieldMeasurementTypeMap, IRDataModel, CanonicalFieldValue } from '../model';
import type { FieldFormatDefinition } from './contract';
import { resolveFormatRegistry } from './definitions';

/**
 * 收集 model 里的 format 声明，按 registry 解析格式，校验 format 与 type 的兼容性，并产出 per-field parser
 * @description format 经 registry 解析出 definition：impliedType 在字段省略 type 时覆盖基础推断；
 *   format 未注册 / 与显式 type 冲突均 fail-loud，避免静默把自定义值误判为缺失
 */
export const collectFormatFields = (
  model: IRDataModel | undefined,
  baseTypes: FieldMeasurementTypeMap,
  userSourceFields: Set<string>,
  registry: ReadonlyMap<string, FieldFormatDefinition> = resolveFormatRegistry(),
): { fieldTypeMap: FieldMeasurementTypeMap; parsers: Map<string, (raw: unknown) => CanonicalFieldValue> } => {
  const fieldTypeMap: FieldMeasurementTypeMap = new Map(baseTypes);
  const parsers = new Map<string, (raw: unknown) => CanonicalFieldValue>();
  if (model === undefined) return { fieldTypeMap, parsers };

  for (const field of model) {
    if (field.format === undefined) continue;
    if (!userSourceFields.has(field.name)) continue;

    const definition = registry.get(field.format);
    if (definition === undefined) {
      throw new RetikzDataError(
        `data: field format "${field.format}" is not registered; pass a FieldFormatDefinition via options.formatDefinitions`,
      );
    }

    const impliedType = definition.impliedType;
    if (field.type !== undefined && field.type !== impliedType) {
      throw new RetikzDataError(
        `data: field "${field.name}" declares type "${field.type}" but format "${field.format}" implies "${impliedType}" (incompatible)`,
      );
    }

    fieldTypeMap.set(field.name, impliedType);
    parsers.set(field.name, definition.parse);
  }

  return { fieldTypeMap, parsers };
};
