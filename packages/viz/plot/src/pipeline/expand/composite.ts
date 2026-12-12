import type { CompositeCoreProviderKey, CoreDependencyProvider, CoreProviderContribution } from '@retikz/core';
import type { ExternalDatasets } from '@retikz/data';
import { mergeExternalDatasets } from '@retikz/data';
import { contourShapeProvider, sectorShapeProvider, createRibbonProviderContribution } from '@retikz/extension';
import { legendProvider } from '@retikz/standard/presentation';

import { RetikzPlotError } from '../../error';
import { PLOT_NAMESPACE } from '../../schemas';
import { createPlotCompositeDefinitions } from './lower';
import type { PlotsLoweringOptions } from './types';

const localLowerOptionKeys = new Set(['layout', 'definitions', 'implementations', 'datasetFieldMaps', 'resolveLabel']);

/** Plot 提供者的运行时参数 */
export type PlotProviderParams = Readonly<{
  /** 按引用名索引的外部行数据集 */
  datasets: ExternalDatasets;
  /** Plot 编译选项 */
  lowerOptions: PlotsLoweringOptions;
}>;

/** Plot Composite provider 的公开完整键 */
export const plotProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: PLOT_NAMESPACE,
  type: 'plot',
});

/** 合并多个 Plot contribution 的 field map */
const mergeDatasetFieldMaps = (optionSets: Array<PlotsLoweringOptions>): PlotsLoweringOptions['datasetFieldMaps'] => {
  const merged: NonNullable<PlotsLoweringOptions['datasetFieldMaps']> = {};

  for (const options of optionSets) {
    for (const [reference, fieldMap] of Object.entries(options.datasetFieldMaps ?? {})) {
      const current = merged[reference] ?? {};

      for (const [field, path] of Object.entries(fieldMap)) {
        if (Object.hasOwn(current, field) && current[field] !== path) {
          throw new RetikzPlotError(
            `[retikz] Plot provider: datasetFieldMaps["${reference}"].${field} resolves to both "${current[field]}" and "${path}".`,
          );
        }

        current[field] = path;
      }

      merged[reference] = current;
    }
  }

  return Object.keys(merged).length > 0 ? merged : undefined;
};

/** 合并多个 Plot contribution 的 mark label resolver */
const mergeResolveLabels = (optionSets: Array<PlotsLoweringOptions>): PlotsLoweringOptions['resolveLabel'] => {
  const merged: NonNullable<PlotsLoweringOptions['resolveLabel']> = {};

  for (const options of optionSets) {
    for (const [markId, resolveLabel] of Object.entries(options.resolveLabel ?? {})) {
      if (Object.hasOwn(merged, markId) && merged[markId] !== resolveLabel) {
        throw new RetikzPlotError(`[retikz] Plot provider: mark "${markId}" received multiple resolveLabel functions.`);
      }

      merged[markId] = resolveLabel;
    }
  }

  return Object.keys(merged).length > 0 ? merged : undefined;
};

/** 合并同一 compile assembly 内所有 Plot 共用的 lowering 选项 */
const mergeLowerOptions = (optionSets: Array<PlotsLoweringOptions>): PlotsLoweringOptions => {
  const shared: Record<string, unknown> = {};

  for (const options of optionSets) {
    for (const [key, value] of Object.entries(options as Record<string, unknown>)) {
      if (value === undefined || localLowerOptionKeys.has(key)) continue;
      if (Object.hasOwn(shared, key) && !Object.is(shared[key], value)) {
        throw new RetikzPlotError(
          `[retikz] Plot provider: plots in one compile assembly must share lower option "${key}".`,
        );
      }

      shared[key] = value;
    }
  }

  for (const group of ['layout', 'definitions', 'implementations'] as const) {
    const merged: Record<string, unknown> = {};
    for (const options of optionSets) {
      for (const [key, value] of Object.entries(options[group] ?? {})) {
        if (value === undefined || (group === 'layout' && (key === 'width' || key === 'height'))) continue;
        if (Object.hasOwn(merged, key) && !Object.is(merged[key], value)) {
          throw new RetikzPlotError(
            `[retikz] Plot provider: plots in one compile assembly must share lower option "${group}.${key}".`,
          );
        }
        merged[key] = value;
      }
    }
    if (Object.keys(merged).length > 0) shared[group] = merged;
  }

  const datasetFieldMaps = mergeDatasetFieldMaps(optionSets);
  const resolveLabel = mergeResolveLabels(optionSets);

  return {
    ...(shared as PlotsLoweringOptions),
    ...(datasetFieldMaps === undefined ? {} : { datasetFieldMaps }),
    ...(resolveLabel === undefined ? {} : { resolveLabel }),
  };
};

/** 合并 Plot 所属参数并物化唯一定义 */
const makePlotDefinition: CoreDependencyProvider<PlotProviderParams>['makeDefinition'] = contributions =>
  createPlotCompositeDefinitions(
    mergeExternalDatasets(contributions.map(params => params.datasets)),
    mergeLowerOptions(contributions.map(params => params.lowerOptions)),
  )[0];

/**
 * 创建携带数据集与编译选项的 Plot 提供者
 * @param datasets 按引用名索引的外部行数据集
 * @param lowerOptions Plot 编译选项
 * @returns 绑定了数据集与编译选项的 Plot `CoreDependencyProvider`
 */
export const createPlotProvider = (
  datasets: ExternalDatasets,
  lowerOptions: PlotsLoweringOptions = {},
): CoreDependencyProvider<PlotProviderParams> =>
  Object.freeze({
    key: plotProviderKey,
    dependencies: Object.freeze([sectorShapeProvider.key, contourShapeProvider.key, legendProvider.key]),
    params: Object.freeze({ datasets: Object.freeze({ ...datasets }), lowerOptions }),
    makeDefinition: makePlotDefinition,
  });

/**
 * 创建 Plot 及其静态依赖形状与图例的完整 Core provider contribution
 * @param datasets 按引用名索引的外部行数据集
 * @param lowerOptions Plot 编译选项
 * @returns 可直接注入 Core 编译流程的 `CoreProviderContribution`
 */
export const createPlotProviderContribution = (
  datasets: ExternalDatasets,
  lowerOptions: PlotsLoweringOptions = {},
): CoreProviderContribution => {
  const plotProvider = createPlotProvider(datasets, lowerOptions);
  const ribbonContribution = createRibbonProviderContribution();

  return Object.freeze({
    roots: Object.freeze([plotProviderKey, ...ribbonContribution.roots]),
    providers: Object.freeze([
      sectorShapeProvider,
      contourShapeProvider,
      legendProvider,
      ...ribbonContribution.providers,
      plotProvider,
    ]),
  });
};
