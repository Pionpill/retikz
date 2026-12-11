import type { TablesLoweringOptions } from '../types';
import { createTableNestedDefinitionProvider, createTableProvider } from './composite';
import type { TableRuntimeContribution, InputTableRuntimeContribution } from './types';

/** 浅拷贝并冻结表格编译选项中的定义列表，防止调用方后续原地修改数组 */
const snapshotLowerOptions = (input: TablesLoweringOptions): TablesLoweringOptions =>
  Object.freeze({
    ...input,
    ...Object.fromEntries(
      (
        [
          'structureDefinitions',
          'presentationDefinitions',
          'formatterDefinitions',
          'visualScaleDefinitions',
          'tableThemeDefinitions',
          'formatDefinitions',
          'fieldOrderDefinitions',
          'transformDefinitions',
          'statisticsReducerDefinitions',
          'rowSelectorDefinitions',
          'regressionDefinitions',
          'transformImplementations',
          'statisticsReducerImplementations',
          'rowSelectorImplementations',
          'regressionImplementations',
        ] satisfies Array<keyof TablesLoweringOptions>
      ).map(key => {
        const entries = input[key];
        return [key, entries === undefined ? undefined : Object.freeze([...entries])];
      }),
    ),
  });

/**
 * 创建可供 React 与 Vanilla 宿主统一聚合的表格运行时提供者贡献
 *
 * @param input 表格数据集、编译扩展选项以及单元格内嵌组合定义
 * @returns 包含根键与提供者列表的运行时贡献对象
 */
export const createTableRuntimeContribution = (input: InputTableRuntimeContribution): TableRuntimeContribution => {
  const tableProvider = createTableProvider(input.data ?? {}, snapshotLowerOptions(input.lowerOptions ?? {}));
  const nestedProviders = (input.composites ?? []).map(createTableNestedDefinitionProvider);

  return {
    roots: Object.freeze([tableProvider.key, ...nestedProviders.map(provider => provider.key)]),
    providers: Object.freeze([tableProvider, ...nestedProviders]),
  };
};
