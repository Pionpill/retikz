import {
  resolveRegressionRegistry,
  resolveRowSelectorRegistry,
  resolveStatisticsReducerRegistry,
  resolveTransformRegistry,
} from '@retikz/data';
import { createReadonlyMap } from '@retikz/foundation';
import { resolveCoordinateRegistry, resolveScaleRegistry } from '@retikz/plot';
import type { ZodType } from 'zod';
import { union, ZodLiteral, ZodObject } from 'zod';

import { RetikzChartError, RetikzChartErrorCode } from '../../error';
import { CHART_NAMESPACE } from '../constants';
import type { AnyChartRecipeDefinition, ChartEncodingRuntime, ChartThemeDefinition } from '../contract';
import { eraseChartRecipeDefinition } from '../contract';
import type { IRChartSource } from '../schemas';
import { parseChartThemeDefinition, assertChartThemeBases } from './theme';
import type {
  ChartProviderRegistry,
  ChartRecipeProviderContribution,
  InputChartRecipeProviderContribution,
  ChartRuntimeDefinitionOptions,
} from './types';

const invalidRegistry = (message: string, path: ReadonlyArray<string | number>, cause?: unknown): RetikzChartError =>
  new RetikzChartError({
    code: RetikzChartErrorCode.ProviderRegistryInvalid,
    message,
    details: { path },
    ...(cause === undefined ? {} : { cause }),
  });

const assertRecipeSchemaIdentity = (
  recipe: AnyChartRecipeDefinition,
  family: string,
  path: ReadonlyArray<string | number>,
): void => {
  const literalStringOf = (schema: ZodObject, field: string, schemaPath: ReadonlyArray<string | number>): string => {
    const fieldSchema = schema.shape[field];
    if (!(fieldSchema instanceof ZodLiteral) || typeof fieldSchema.value !== 'string') {
      throw invalidRegistry(`Chart recipe schema field "${field}" must be a string literal`, [...schemaPath, field]);
    }

    return fieldSchema.value;
  };

  const sourceSchema = recipe.schema;
  if (!(sourceSchema instanceof ZodObject)) {
    throw invalidRegistry('Chart recipe schema must be a strict Source object schema', path);
  }

  const namespace = literalStringOf(sourceSchema, 'namespace', path);
  if (namespace !== CHART_NAMESPACE) {
    throw invalidRegistry(`Chart recipe "${recipe.chartType}" schema namespace must be "${CHART_NAMESPACE}"`, [
      ...path,
      'namespace',
    ]);
  }

  const schemaFamily = literalStringOf(sourceSchema, 'type', path);
  if (schemaFamily !== family) {
    throw invalidRegistry(`Chart recipe "${recipe.chartType}" schema family must match "${family}"`, [...path, 'type']);
  }

  const recipeSchema = sourceSchema.shape.recipe;
  if (!(recipeSchema instanceof ZodObject)) {
    throw invalidRegistry('Chart recipe schema field "recipe" must be an object schema', [...path, 'recipe']);
  }

  const schemaChartType = literalStringOf(recipeSchema, 'chartType', [...path, 'recipe']);
  if (schemaChartType !== recipe.chartType) {
    throw invalidRegistry(`Chart recipe schema chartType must match "${recipe.chartType}"`, [
      ...path,
      'recipe',
      'chartType',
    ]);
  }
};

const assertSlots = (recipe: AnyChartRecipeDefinition, path: ReadonlyArray<string | number>): void => {
  const encodingSlots = new Set<string>();

  for (const [slotIndex, slot] of recipe.encodingSlots.entries()) {
    if (slot.length === 0 || encodingSlots.has(slot)) {
      throw invalidRegistry(`Chart recipe "${recipe.chartType}" contains an invalid or duplicate encoding slot`, [
        ...path,
        'encodingSlots',
        slotIndex,
      ]);
    }

    encodingSlots.add(slot);
  }

  for (const [owner, slots] of Object.entries(recipe.consumes)) {
    const seen = new Set<string>();

    for (const [slotIndex, slot] of slots.entries()) {
      if (slot.length === 0 || seen.has(slot)) {
        throw invalidRegistry(`Chart recipe "${recipe.chartType}" contains an invalid or duplicate consumed slot`, [
          ...path,
          'consumes',
          owner,
          slotIndex,
        ]);
      }

      if (owner === 'encodings' && !encodingSlots.has(slot)) {
        throw invalidRegistry(`Chart recipe "${recipe.chartType}" consumes unknown encoding slot "${slot}"`, [
          ...path,
          'consumes',
          owner,
          slotIndex,
        ]);
      }

      seen.add(slot);
    }
  }

  const kinds = new Set<string>();

  for (const [bindingIndex, binding] of recipe.marks.entries()) {
    const kind = binding.definition.kind;
    if (kind.length === 0 || kinds.has(kind)) {
      throw invalidRegistry(`Chart recipe "${recipe.chartType}" contains an invalid or duplicate mark binding`, [
        ...path,
        'marks',
        bindingIndex,
      ]);
    }

    kinds.add(kind);

    for (const [owner, slots] of Object.entries(binding.inherit)) {
      if (owner !== 'encodings' && owner !== 'properties') {
        throw invalidRegistry(`Chart mark binding has an unknown inherited owner "${owner}"`, [
          ...path,
          'marks',
          bindingIndex,
          'inherit',
          owner,
        ]);
      }

      const seen = new Set<string>();

      for (const [slotIndex, slot] of slots.entries()) {
        if (slot.length === 0 || seen.has(slot)) {
          throw invalidRegistry(`Chart mark binding contains an invalid or duplicate inherited slot "${slot}"`, [
            ...path,
            'marks',
            bindingIndex,
            'inherit',
            owner,
            slotIndex,
          ]);
        }

        if (owner === 'encodings' && !encodingSlots.has(slot)) {
          throw invalidRegistry(`Chart mark binding inherits unknown recipe encoding slot "${slot}"`, [
            ...path,
            'marks',
            bindingIndex,
            'inherit',
            owner,
            slotIndex,
          ]);
        }

        seen.add(slot);
      }
    }
  }
};

const runtimeDefinitionKeys = [
  'coordinates',
  'transforms',
  'statisticsReducers',
  'regressions',
  'rowSelectors',
  'scales',
  'channels',
] as const satisfies ReadonlyArray<keyof ChartRuntimeDefinitionOptions>;

/** 校验同一 Chart provider 中的配方共享同一组 Plot lowering 运行期定义 */
const sharedRuntimeDefinitionsOf = (
  contributions: ReadonlyArray<Pick<ChartRecipeProviderContribution, 'runtimeDefinitions'>>,
): ChartRuntimeDefinitionOptions => {
  const shared: Partial<ChartRuntimeDefinitionOptions> = {};

  for (const key of runtimeDefinitionKeys) {
    const values = contributions.map(contribution => contribution.runtimeDefinitions?.[key]);
    const first = values[0];
    if (values.some(value => value !== first)) {
      throw invalidRegistry(`Chart provider contributions must share the same ${key} array`, [
        'runtimeDefinitions',
        key,
      ]);
    }

    if (first !== undefined) Object.assign(shared, { [key]: first });
  }

  return shared;
};

/** 复用 Data 与 Plot 注册表解析器建立 Chart 编码运行期定义映射 */
const resolveEncodingRuntime = (definitions: ChartRuntimeDefinitionOptions): ChartEncodingRuntime => {
  try {
    return Object.freeze({
      transforms: createReadonlyMap(resolveTransformRegistry(definitions.transforms)),
      regressions: createReadonlyMap(resolveRegressionRegistry(definitions.regressions)),
      reducers: createReadonlyMap(resolveStatisticsReducerRegistry(definitions.statisticsReducers)),
      selectors: createReadonlyMap(resolveRowSelectorRegistry(definitions.rowSelectors)),
      scales: createReadonlyMap(resolveScaleRegistry(definitions.scales)),
      channels: definitions.channels,
      coordinates: createReadonlyMap(resolveCoordinateRegistry(definitions.coordinates)),
    });
  } catch (error) {
    throw invalidRegistry('Chart provider contains invalid runtime Definitions', ['runtimeDefinitions'], error);
  }
};

const duplicateDefinition = (label: string, key: string): RetikzChartError =>
  new RetikzChartError({
    code: RetikzChartErrorCode.ProviderDefinitionDuplicate,
    message: `${label} "${key}" is registered more than once`,
    details: { path: [label, key] },
  });

/**
 * 合并并校验当前编译边界的配方、schema 与编码运行期注册表
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @param contributions 同属一个 family 的 Chart 配方 contribution 列表
 * @returns 不含命名主题映射的配方注册表对象
 * @throws {RetikzChartError} 当列表为空、family 不一致、schema 标识不匹配、槽位非法或存在重复配方时抛出
 */
export const resolveChartRecipeRegistry = <TSource extends IRChartSource>(
  contributions: ReadonlyArray<InputChartRecipeProviderContribution<TSource>>,
): Omit<ChartProviderRegistry, 'themes'> => {
  const assertRecipe = (recipe: AnyChartRecipeDefinition, family: string, index: number): void => {
    const path = ['recipes', index, recipe.chartType] as const;
    if (recipe.chartType.length === 0) throw invalidRegistry('Chart recipe chartType must be non-empty', path);

    assertRecipeSchemaIdentity(recipe, family, [...path, 'schema']);
    assertSlots(recipe, [...path]);
  };

  if (contributions.length === 0)
    throw invalidRegistry('Chart provider requires at least one active recipe', ['recipes']);

  const family = contributions[0].family;
  if (family.length === 0) throw invalidRegistry('Chart provider family must be non-empty', ['family']);

  const recipes = new Map<string, AnyChartRecipeDefinition>();
  const seenContributions = new Set<InputChartRecipeProviderContribution<TSource>>();

  for (const [index, contribution] of contributions.entries()) {
    if (seenContributions.has(contribution)) continue;

    seenContributions.add(contribution);
    if (contribution.family !== family) {
      throw invalidRegistry('Chart provider contributions must belong to one family', ['family', contribution.family]);
    }

    const recipe = eraseChartRecipeDefinition(contribution.recipe);
    assertRecipe(recipe, family, index);
    const existingRecipe = recipes.get(recipe.chartType);
    if (existingRecipe !== undefined && existingRecipe !== recipe) {
      throw duplicateDefinition('recipes', recipe.chartType);
    }

    recipes.set(recipe.chartType, recipe);
  }

  const recipeMap = createReadonlyMap(recipes);

  const runtime = resolveEncodingRuntime(sharedRuntimeDefinitionsOf([...seenContributions]));

  const schemas = [...recipes.values()].map(recipe => recipe.schema);
  const schema: ZodType<IRChartSource> =
    schemas.length === 1
      ? schemas[0]
      : union(schemas as [ZodType<IRChartSource>, ZodType<IRChartSource>, ...Array<ZodType<IRChartSource>>]);

  return Object.freeze({
    family,
    recipes: recipeMap,
    schema,
    runtime,
  });
};

/**
 * 在正式编译边界合并配方注册表与命名主题定义，并校验主题继承链
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @param contributions 同属一个 family 的 Chart 配方 contribution 列表
 * @returns 包含配方、主题、联合 schema 与运行期定义的完整注册表
 * @throws {RetikzChartError} 当配方注册失败、主题定义非法、主题重名、父主题缺失或存在继承环时抛出
 */
export const resolveChartProviderRegistry = <TSource extends IRChartSource>(
  contributions: ReadonlyArray<InputChartRecipeProviderContribution<TSource>>,
): ChartProviderRegistry => {
  const recipes = resolveChartRecipeRegistry(contributions);
  const themes = new Map<string, ChartThemeDefinition>();
  const themeSources = new Map<string, ChartThemeDefinition>();
  const parsedThemes = new Map<ChartThemeDefinition, ChartThemeDefinition>();
  const chartThemeDefinitions = contributions.flatMap(contribution => contribution.chartThemeDefinitions);
  for (const theme of chartThemeDefinitions) {
    const parsedTheme = parsedThemes.get(theme) ?? parseChartThemeDefinition(theme, recipes.recipes);
    parsedThemes.set(theme, parsedTheme);
    const existingThemeSource = themeSources.get(parsedTheme.name);
    if (existingThemeSource !== undefined && existingThemeSource !== theme) {
      throw duplicateDefinition('themes', parsedTheme.name);
    }

    themeSources.set(parsedTheme.name, theme);
    themes.set(parsedTheme.name, parsedTheme);
  }

  assertChartThemeBases(themes);

  return Object.freeze({ ...recipes, themes: createReadonlyMap(themes) });
};
