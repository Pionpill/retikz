import type {
  AnyCoordinateDefinition,
  IRPlot,
  IRPlotCoordinateOperation,
  IRPlotDefaults,
  IRPlotGuide,
  IRPlotMark,
  IRPlotScaleOperation,
} from '@retikz/plot';
import {
  PlotSchema,
  bindCoordinateScaleNames,
  mergePlotDefaults,
  readCoordinateScaleNames,
  resolvePlotFacetComposition,
} from '@retikz/plot';
import { ZodError } from 'zod';

import { RetikzChartError, RetikzChartErrorCode } from '../../error';
import type {
  ChartEncodingResolution,
  ChartEncodingRuntime,
  ChartRecipeDefinition,
  ChartRecipeResolution,
} from '../contract/recipe';
import type { IRChartPlotExtension, IRChartSource } from '../schemas';

const invalidPlot = (message: string, path: ReadonlyArray<string | number>, cause?: unknown): RetikzChartError =>
  new RetikzChartError({
    code: RetikzChartErrorCode.ResolvePlotInvalid,
    message,
    details: { path },
    ...(cause === undefined ? {} : { cause }),
  });

const issuePathOf = (issue: ZodError['issues'][number]): ReadonlyArray<string | number> => {
  const unknownKey = issue.code === 'unrecognized_keys' ? issue.keys.at(0) : undefined;
  const path = issue.path.map(segment => (typeof segment === 'symbol' ? String(segment) : segment));

  return unknownKey === undefined ? path : [...path, typeof unknownKey === 'symbol' ? String(unknownKey) : unknownKey];
};

const scaleNamesOf = (
  scales: ReadonlyArray<IRPlotScaleOperation>,
  path: ReadonlyArray<string | number>,
): Set<string> => {
  const names = new Set<string>();

  for (const [index, scale] of scales.entries()) {
    if (names.has(scale.name)) throw invalidPlot(`Duplicate Plot scale "${scale.name}"`, [...path, index, 'name']);
    names.add(scale.name);
  }

  return names;
};

/** 按 recipe 的 replaceable 标记组合 Plot scale scaffold 与显式 scales */
const resolveChartPlotScales = (
  recipe: ChartRecipeResolution,
  encodings: ChartEncodingResolution,
  extension: IRChartPlotExtension | undefined,
): ReadonlyArray<IRPlotScaleOperation> => {
  const authored = encodings.extensionScales ?? extension?.scales ?? [];
  scaleNamesOf(authored, ['plotExtension', 'scales']);
  const recipeEntries = recipe.scaffold.scales.filter(entry => !encodings.removedRecipeScales.has(entry.value.name));
  const recipeScales = recipeEntries.map(({ value }) => value);
  const recipeNames = scaleNamesOf(recipeScales, ['recipe', 'scales']);
  const authoredByName = new Map(authored.map(scale => [scale.name, scale]));

  const scales = recipeEntries.map(entry => {
    const authoredScale = authoredByName.get(entry.value.name);
    if (authoredScale === undefined) return entry.value;
    if (!entry.replaceable) {
      throw invalidPlot(`Plot scale "${entry.value.name}" is not replaceable by Chart Source`, [
        'plotExtension',
        'scales',
        authored.findIndex(scale => scale.name === entry.value.name),
      ]);
    }

    return authoredScale;
  });
  const encodingNames = scaleNamesOf(encodings.scales, ['recipe', 'encodings']);
  const additions = authored.filter(scale => !recipeNames.has(scale.name) && !encodingNames.has(scale.name));

  return [...scales, ...encodings.scales, ...additions];
};

const requireCoordinateDefinition = (
  coordinate: IRPlotCoordinateOperation,
  runtime: ChartEncodingRuntime,
  path: ReadonlyArray<string | number>,
): AnyCoordinateDefinition => {
  const definition = runtime.coordinates.get(coordinate.type);
  if (definition === undefined) {
    throw invalidPlot(`Plot coordinate type "${coordinate.type}" is not registered`, path);
  }

  return definition;
};

const assertCompatibleCoordinateRoles = (
  recipeDefinition: AnyCoordinateDefinition,
  authoredDefinition: AnyCoordinateDefinition,
): void => {
  const recipeRoles = recipeDefinition.roles;
  const authoredRoles = authoredDefinition.roles;
  if (
    recipeRoles.length !== authoredRoles.length ||
    recipeRoles.some((role, roleIndex) => role !== authoredRoles[roleIndex])
  ) {
    throw invalidPlot(
      `Plot coordinate replacement roles [${authoredRoles.join(', ')}] must match recipe roles [${recipeRoles.join(', ')}]`,
      ['coordinate'],
    );
  }
};

const resolveChartCoordinate = (
  recipeCoordinate: IRPlotCoordinateOperation | undefined,
  authoredCoordinate: IRPlotCoordinateOperation | undefined,
  encodings: ChartEncodingResolution,
  runtime: ChartEncodingRuntime,
): IRPlotCoordinateOperation => {
  const recipeDefinition =
    recipeCoordinate === undefined
      ? undefined
      : requireCoordinateDefinition(recipeCoordinate, runtime, ['recipe', 'spatial', 'coordinate']);
  const authoredDefinition =
    authoredCoordinate === undefined
      ? undefined
      : requireCoordinateDefinition(authoredCoordinate, runtime, ['coordinate']);
  if (recipeDefinition !== undefined && authoredDefinition !== undefined) {
    assertCompatibleCoordinateRoles(recipeDefinition, authoredDefinition);
  }

  const selectedCoordinate = authoredCoordinate ?? recipeCoordinate;
  const selectedDefinition = authoredDefinition ?? recipeDefinition;
  if (selectedCoordinate === undefined || selectedDefinition === undefined) {
    throw invalidPlot('Chart coordinate scale binding requires a coordinate spatial source', ['recipe', 'spatial']);
  }

  try {
    const parsedRecipe =
      recipeCoordinate === undefined || recipeDefinition === undefined
        ? undefined
        : (recipeDefinition.schema.parse(recipeCoordinate) as IRPlotCoordinateOperation);
    const parsedAuthored =
      authoredCoordinate === undefined || authoredDefinition === undefined
        ? undefined
        : (authoredDefinition.schema.parse(authoredCoordinate) as IRPlotCoordinateOperation);
    const scaleNames = {
      ...(parsedRecipe === undefined || recipeDefinition === undefined
        ? {}
        : readCoordinateScaleNames(recipeDefinition, parsedRecipe)),
      ...(parsedAuthored === undefined || authoredDefinition === undefined
        ? {}
        : readCoordinateScaleNames(authoredDefinition, parsedAuthored)),
      ...encodings.positionScales,
    };
    return bindCoordinateScaleNames(selectedDefinition, selectedCoordinate, scaleNames);
  } catch (error) {
    if (error instanceof ZodError) {
      const coordinatePath = authoredCoordinate === undefined ? ['recipe', 'spatial', 'coordinate'] : ['coordinate'];
      throw invalidPlot(
        'Resolved Chart coordinate does not match its Plot CoordinateDefinition schema',
        coordinatePath,
        error,
      );
    }

    throw error;
  }
};

/** 按 recipe 的 spatial replaceable 标记组合 coordinate / composition */
const resolveChartPlotSpatial = (
  recipe: ChartRecipeResolution,
  encodings: ChartEncodingResolution,
  authoredCoordinate: IRPlotCoordinateOperation | undefined,
  extension: IRChartPlotExtension | undefined,
  runtime: ChartEncodingRuntime,
): Pick<IRPlot, 'coordinate' | 'composition'> => {
  const authoredComposition = extension?.composition;
  const spatial = recipe.scaffold.spatial;

  if (encodings.spatial !== undefined) {
    if (authoredComposition !== undefined) {
      throw invalidPlot('Chart composition encoding cannot be combined with a Plot composition extension', [
        'plotExtension',
        'composition',
      ]);
    }

    if ('composition' in spatial) {
      throw invalidPlot('Chart composition encoding requires a single recipe coordinate scaffold', [
        'recipe',
        'encodings',
        encodings.spatial.kind,
      ]);
    }

    if (authoredCoordinate !== undefined && !spatial.replaceable) {
      throw invalidPlot('Recipe spatial scaffold is not replaceable by Chart Source', ['coordinate']);
    }

    const coordinate = resolveChartCoordinate(spatial.coordinate, authoredCoordinate, encodings, runtime);

    return {
      composition: resolvePlotFacetComposition(
        {
          id: encodings.spatial.id,
          ...(encodings.spatial.row === undefined ? {} : { row: encodings.spatial.row }),
          ...(encodings.spatial.column === undefined ? {} : { column: encodings.spatial.column }),
          ...encodings.spatial.options,
        },
        { coordinate, templateViewId: encodings.spatial.view },
      ),
    };
  }

  if (authoredCoordinate !== undefined || authoredComposition !== undefined) {
    if (!spatial.replaceable) {
      throw invalidPlot(
        'Recipe spatial scaffold is not replaceable by Chart Source',
        authoredCoordinate === undefined ? ['plotExtension', 'composition'] : ['coordinate'],
      );
    }

    if (authoredCoordinate === undefined) {
      if (Object.keys(encodings.positionScales).length > 0) {
        throw invalidPlot('Chart position scale encoding requires a coordinate spatial source', [
          'plotExtension',
          'composition',
        ]);
      }

      return { composition: authoredComposition };
    }

    return {
      coordinate: resolveChartCoordinate(
        'coordinate' in spatial ? spatial.coordinate : undefined,
        authoredCoordinate,
        encodings,
        runtime,
      ),
    };
  }

  if ('coordinate' in spatial) {
    return { coordinate: resolveChartCoordinate(spatial.coordinate, undefined, encodings, runtime) };
  }

  if (Object.keys(encodings.positionScales).length > 0) {
    throw invalidPlot('Chart position scale encoding cannot target a recipe composition scaffold', [
      'recipe',
      'encodings',
    ]);
  }

  return { composition: spatial.composition };
};

/** 按 recipe 的 guides replaceable 标记组合 guides */
const resolveChartPlotGuides = (
  recipe: ChartRecipeResolution,
  extension: IRChartPlotExtension | undefined,
): ReadonlyArray<IRPlotGuide> | undefined => {
  const authored = extension?.guides;
  const scaffold = recipe.scaffold.guides;
  if (authored === undefined) return scaffold?.value;
  if (scaffold === undefined) return authored;
  if (!scaffold.replaceable) {
    throw invalidPlot('Recipe guides are not replaceable by Chart Source', ['plotExtension', 'guides']);
  }

  return authored;
};

/**
 * 组合配方公共结构、字段编码结果、语义图元、主题默认与 `plotExtension`，并经 `PlotSchema` 校验生成完整 Plot IR
 * @param source 待解析的 Chart Source IR
 * @param definition 配方可选的 scale / guide 默认值补齐钩子
 * @param recipe 配方解析产出的公共结构与内建语义图元
 * @param encodings 编码解析阶段产出的变换、比例尺与分面结果
 * @param chartMarks 合并覆盖后的 Chart 语义 Plot mark 序列
 * @param runtime 与 Plot lowering 共享的 Definition 注册表
 * @param themePlotDefaults 来自 Chart 命名主题链的 Plot 默认片段
 * @returns 通过 `PlotSchema` 校验的完整 `IRPlot`
 * @throws {RetikzChartError} 当不可替换项被覆盖、坐标系不兼容或最终 Plot 未通过 `PlotSchema` 校验时抛出
 */
export const resolveChartPlot = (
  source: IRChartSource,
  definition: Pick<ChartRecipeDefinition, 'resolveGuideDefaults' | 'resolveScaleDefaults'>,
  recipe: ChartRecipeResolution,
  encodings: ChartEncodingResolution,
  chartMarks: ReadonlyArray<IRPlotMark>,
  runtime: ChartEncodingRuntime,
  themePlotDefaults: IRPlotDefaults | undefined,
): IRPlot => {
  const extension = source.plotExtension;
  const spatial = resolveChartPlotSpatial(recipe, encodings, source.coordinate, extension, runtime);
  const mergedGuides = resolveChartPlotGuides(recipe, extension);
  const mergedScales = resolveChartPlotScales(recipe, encodings, extension);
  const identifiedMarks = new Map<number, IRPlotMark>();

  const identifyMark = (index: number): string => {
    const previous = identifiedMarks.get(index);
    if (typeof previous?.id === 'string') return previous.id;

    const mark = chartMarks[index];
    let id = typeof mark.id === 'string' ? mark.id : `__chart.mark.${index}`;
    if (mark.id === undefined) {
      const occupied = new Set(
        [...chartMarks, ...(extension?.marks ?? []), ...identifiedMarks.values()].map(item => item.id),
      );

      while (occupied.has(id)) id += '.point';
    }

    identifiedMarks.set(index, { ...mark, id });

    return id;
  };

  const scales =
    definition.resolveScaleDefaults?.({
      identifyMark,
      source,
      encodings,
      chartMarks,
      scales: mergedScales,
      spatial,
    }) ?? mergedScales;
  const guides =
    definition.resolveGuideDefaults?.({
      source,
      encodings,
      chartMarks,
      scales,
      spatial,
      guides: mergedGuides ?? [],
      runtime,
    }) ?? mergedGuides;
  const marks = [...chartMarks.map((mark, index) => identifiedMarks.get(index) ?? mark), ...(extension?.marks ?? [])];
  const transforms = [
    ...(extension?.transform ?? []),
    ...encodings.transform,
    ...(recipe.scaffold.transform ?? []).map(operation => ({ operation })),
  ];

  const candidate = {
    namespace: 'plot' as const,
    type: 'plot' as const,
    ...(source.id === undefined ? {} : { id: `${source.id}/plot` }),
    data: source.data,
    ...(source.dataExecution === undefined ? {} : { dataExecution: source.dataExecution }),
    ...(transforms.length === 0 ? {} : { transform: transforms }),
    scales,
    ...(themePlotDefaults === undefined && extension?.defaultPlot === undefined
      ? {}
      : { defaultPlot: mergePlotDefaults(themePlotDefaults, extension?.defaultPlot) }),
    ...(extension?.plotRules === undefined ? {} : { plotRules: extension.plotRules }),
    ...spatial,
    marks,
    ...(guides === undefined ? {} : { guides }),
    ...(extension?.meta === undefined ? {} : { meta: extension.meta }),
  };

  try {
    return PlotSchema.parse(candidate);
  } catch (error) {
    if (error instanceof ZodError) {
      const paths = error.issues.map(issue => {
        const plotPath = issuePathOf(issue);
        if (plotPath[0] === 'marks' && typeof plotPath[1] === 'number') {
          const extensionIndex = plotPath[1] - chartMarks.length;
          return extensionIndex >= 0 ? ['plotExtension', 'marks', extensionIndex, ...plotPath.slice(2)] : ['recipe'];
        }
        if (encodings.spatial !== undefined && plotPath[0] === 'composition')
          return [
            'recipe',
            'encodings',
            encodings.spatial.kind,
            ...(plotPath[1] === 'arrangements' && plotPath[2] === 0 ? plotPath.slice(3) : []),
          ];
        if (source.coordinate !== undefined && plotPath[0] === 'coordinate') return plotPath;
        const [field, index, ...rest] = plotPath;
        if (field === 'scales' && typeof index === 'number') {
          const authoredIndex = extension?.scales?.findIndex(scale => scale.name === scales[index]?.name) ?? -1;
          return authoredIndex < 0 ? ['recipe'] : ['plotExtension', field, authoredIndex, ...rest];
        }
        if (field === 'guides' && typeof index === 'number') {
          const guide = guides?.[index];
          const authoredIndex = guide === undefined ? -1 : (extension?.guides?.indexOf(guide) ?? -1);
          return authoredIndex < 0 ? ['recipe'] : ['plotExtension', field, authoredIndex, ...rest];
        }
        if (field === 'transform' && typeof index === 'number') {
          return index < (extension?.transform?.length ?? 0) ? ['plotExtension', ...plotPath] : ['recipe'];
        }
        if (typeof field === 'string' && extension && Object.hasOwn(extension, field))
          return ['plotExtension', ...plotPath];
        return ['recipe'];
      });
      throw new RetikzChartError({
        code: RetikzChartErrorCode.ResolvePlotInvalid,
        message: 'Resolved Chart Plot does not match PlotSchema',
        details: { path: paths[0] ?? [], paths },
        cause: error,
      });
    }

    throw error;
  }
};
