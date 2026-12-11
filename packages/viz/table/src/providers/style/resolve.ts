import { resolveDefaultCoreThemeColors, ThemeMode } from '@retikz/core';

import type { TableThemeDefinition } from '../../contract';
import { RetikzTableError } from '../../error';
import type { IRTableDefaults } from '../../schemas';
import type { DeepReadonly } from '../../shared';
import { deepFreeze } from '../../shared';
import { cloneTableBaselineDefaults } from './presets';
import { resolveTableThemeRegistry } from './registry';
import type { TableThemeContext, TableThemeDefaultsResolution, TableThemeDefaultsSource } from './types';

const defaultTheme: TableThemeContext = {
  mode: ThemeMode.Light,
  colors: resolveDefaultCoreThemeColors(ThemeMode.Light),
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const clone = <T>(value: T): T => structuredClone(value);

/** 清除默认样式补丁中的 `null` 清除标记及由此产生的空分组对象 */
const pruneClearedRecords = (value: unknown, preserveRoot = false): unknown => {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) return value.map(item => clone(item));
  if (!isRecord(value)) return clone(value);

  const result: Record<string, unknown> = {};
  Object.entries(value).forEach(([field, child]) => {
    const pruned = pruneClearedRecords(child);
    if (pruned === undefined) return;
    if (isRecord(pruned) && Object.keys(pruned).length === 0) return;

    result[field] = pruned;
  });

  return preserveRoot || Object.keys(result).length > 0 ? result : undefined;
};

const mergeRecord = (
  current: Record<string, unknown>,
  patch: Record<string, unknown>,
  atomicField = 'background',
): Record<string, unknown> => {
  const result = clone(current);
  Object.entries(patch).forEach(([field, value]) => {
    if (value === undefined) return;
    if (value === null) {
      delete result[field];
      return;
    }

    if (
      isRecord(result[field]) &&
      isRecord(value) &&
      (Object.hasOwn(result[field], 'kind') || Object.hasOwn(value, 'kind'))
    ) {
      result[field] = clone(value);
      return;
    }

    if (isRecord(result[field]) && isRecord(value) && field !== atomicField) {
      result[field] = mergeRecord(result[field], value, atomicField);
      return;
    }

    result[field] = clone(value);
  });

  return result;
};

const mergeAppearanceDefaults = (
  current: Record<string, unknown> | undefined,
  patch: Record<string, unknown>,
): Record<string, unknown> => mergeRecord(current ?? {}, patch);

const mergeLayoutDefaults = (
  current: Record<string, unknown> | undefined,
  patch: Record<string, unknown>,
): Record<string, unknown> => mergeRecord(current ?? {}, patch);

/**
 * 按表格默认样式语义合并两份稀疏默认值片段
 *
 * @param current 下层默认值片段
 * @param patch 上层覆盖补丁；字段为 `null` 时清除下层对应默认值
 * @returns 合并并清理空分组后的独立默认值副本
 */
export const mergeTableDefaults = (
  current: IRTableDefaults | undefined,
  patch: DeepReadonly<IRTableDefaults> | undefined,
): IRTableDefaults => {
  if (patch === undefined) return clone(current ?? {});

  const result: Record<string, unknown> = clone(current ?? {});
  if (patch.defaultAppearance === null) {
    delete result.defaultAppearance;
  } else if (isRecord(patch.defaultAppearance)) {
    result.defaultAppearance = mergeAppearanceDefaults(
      isRecord(result.defaultAppearance) ? result.defaultAppearance : undefined,
      patch.defaultAppearance,
    );
  }

  if (patch.layout === null) {
    delete result.layout;
  } else if (isRecord(patch.layout)) {
    result.layout = mergeLayoutDefaults(isRecord(result.layout) ? result.layout : undefined, patch.layout);
  }

  if (patch.defaultCellLayout === null) {
    delete result.defaultCellLayout;
  } else if (isRecord(patch.defaultCellLayout)) {
    result.defaultCellLayout = mergeRecord(
      isRecord(result.defaultCellLayout) ? result.defaultCellLayout : {},
      patch.defaultCellLayout,
      'padding',
    );
  }

  if (patch.defaultVisual === null) {
    delete result.defaultVisual;
  } else if (isRecord(patch.defaultVisual)) {
    result.defaultVisual = mergeRecord(isRecord(result.defaultVisual) ? result.defaultVisual : {}, patch.defaultVisual);
  }

  return pruneClearedRecords(result, true) as IRTableDefaults;
};

const sourceRecordsOf = (layers: ReadonlyArray<TableThemeDefaultsSource>): ReadonlyArray<TableThemeDefaultsSource> =>
  layers.map(layer => ({
    kind: layer.kind,
    path: layer.path,
    ...(layer.defaults === undefined ? {} : { defaults: clone(layer.defaults) }),
  }));

/**
 * 根据生效 Core 主题与已注入表格主题定义解析表格默认样式
 *
 * @param effectiveTheme 当前生效的 Core 主题上下文，默认采用浅色主题与默认调色板
 * @param tableThemeDefinitions 可选的表格主题定义列表
 * @returns 已冻结的表格默认样式解析结果与按级联顺序排列的来源层记录
 * @throws {RetikzTableError} 当指定了主题名称但未注册对应定义、存在重复注册或主题解析器抛错时抛出
 */
export const resolveTableThemeDefaults = (
  effectiveTheme: TableThemeContext = defaultTheme,
  tableThemeDefinitions: ReadonlyArray<TableThemeDefinition> | undefined = undefined,
): TableThemeDefaultsResolution => {
  const { name, mode, colors } = effectiveTheme;
  const definitions = resolveTableThemeRegistry(tableThemeDefinitions);
  const definition = name === undefined ? undefined : definitions.get(name);
  if (name !== undefined && definition === undefined) {
    throw new RetikzTableError(`Table theme '${name}' is not registered.`);
  }

  const neutralDefaults = mergeTableDefaults(cloneTableBaselineDefaults(mode), {
    defaultVisual: { categorical: [...colors.categorical] },
  });
  const layers: Array<TableThemeDefaultsSource> = [
    { kind: 'neutral', path: `$default/${mode}`, defaults: neutralDefaults },
  ];
  if (definition !== undefined) {
    try {
      const source = clone(definition.resolve(effectiveTheme));
      layers.push({
        kind: 'style',
        path: `$style/${name}/${mode}`,
        ...(source.defaults === undefined ? {} : { defaults: source.defaults }),
      });
    } catch (cause) {
      throw new RetikzTableError(`Table theme '${name}' resolution failed.`, { cause });
    }
  }

  const defaults = layers.reduce<IRTableDefaults>(
    (resolvedDefaults, layer) => mergeTableDefaults(resolvedDefaults, layer.defaults),
    {},
  );

  return deepFreeze({
    ...(name === undefined ? {} : { name }),
    mode,
    defaults,
    layers: sourceRecordsOf(layers),
  });
};
