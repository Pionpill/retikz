import type { JsonObject } from '@retikz/foundation';
import type { IRPlotMark } from '@retikz/plot';

import { RetikzChartError, RetikzChartErrorCode } from '../../error';
import { ChartWarningCode } from '../../warning';
import type { ChartMarkBinding } from '../contract/mark';
import type { ChartRecipeDefinition, ChartRecipeResolution, ChartSlotConsumption } from '../contract/recipe';
import type { IRChartSource } from '../schemas';
import type { ChartResolveWarning, InheritedChartMarkSlots } from './types';

type AuthoredChartMarkResolution = Readonly<{
  kind: string;
  index: number;
  override: boolean;
  plotMarks: ReadonlyArray<IRPlotMark>;
}>;

type ChartMarksResolution = Readonly<{
  authoredMarks: ReadonlyArray<AuthoredChartMarkResolution>;
  consumption: ChartSlotConsumption;
}>;

type ChartSemanticMarksResolution = Readonly<{
  marks: ReadonlyArray<IRPlotMark>;
  warnings: ReadonlyArray<ChartResolveWarning>;
}>;

/** 为一个 Chart 语义 mark 组写入 Plot 默认颜色组，并隔离局部颜色组 */
const withDefaultColorGroup = (marks: ReadonlyArray<IRPlotMark>, groupIndex: number): ReadonlyArray<IRPlotMark> =>
  marks.map(mark => {
    const localColorGroup = mark.defaultColorGroup;
    const defaultColorGroup =
      localColorGroup === undefined
        ? `__chart.default-color.${groupIndex}`
        : `__chart.default-color.${groupIndex}.${localColorGroup}`;

    return { ...mark, defaultColorGroup };
  });

const invalidMark = (message: string, path: ReadonlyArray<string | number>, cause?: unknown): RetikzChartError =>
  new RetikzChartError({
    code: RetikzChartErrorCode.ResolveInputInvalid,
    message,
    details: { path },
    ...(cause === undefined ? {} : { cause }),
  });

const pickSlots = (values: JsonObject, names?: ReadonlyArray<string>): JsonObject => {
  if (names === undefined) return {};

  const picked: JsonObject = {};

  for (const name of names) if (Object.hasOwn(values, name)) picked[name] = structuredClone(values[name]);

  return picked;
};

const inheritedSlotsOf = (
  source: IRChartSource,
  resolvedEncodings: JsonObject,
  binding: ChartMarkBinding,
): InheritedChartMarkSlots => ({
  encodings: pickSlots(resolvedEncodings, binding.inherit.encodings),
  properties: pickSlots(source.recipe.properties ?? {}, binding.inherit.properties),
});

const resolveOneMark = (
  source: IRChartSource,
  mark: JsonObject,
  binding: ChartMarkBinding,
  resolvedEncodings: JsonObject,
): ReadonlyArray<IRPlotMark> => {
  const resolution = binding.definition.resolve({
    chartType: source.recipe.chartType,
    source: mark,
    inherited: inheritedSlotsOf(source, resolvedEncodings, binding),
  });
  return resolution.marks;
};

/**
 * 按配方声明的 mark binding 解析作者侧 `recipe.marks` 并汇总其继承消费的槽位
 * @param source 待解析的 Chart Source IR
 * @param recipe 包含 `chartType` 与允许 mark binding 列表的配方定义
 * @param resolvedEncodings 经编码解析阶段产出的直接字段绑定对象
 * @returns 解析后的作者侧图元列表及各 mark 继承消费的槽位集合
 * @throws {RetikzChartError} 当 mark `kind` 非法、未被当前配方允许或同类 mark 重复声明 `override: true` 时抛出
 */
export const resolveChartMarks = (
  source: IRChartSource,
  recipe: Pick<ChartRecipeDefinition, 'chartType' | 'marks'>,
  resolvedEncodings: JsonObject,
): ChartMarksResolution => {
  const authoredMarks = source.recipe.marks ?? [];
  const marks: Array<AuthoredChartMarkResolution> = [];
  const encodings = new Set<string>();
  const properties = new Set<string>();
  const overrideIndices = new Map<string, number>();

  for (const [index, mark] of authoredMarks.entries()) {
    const kind = mark.kind;
    if (typeof kind !== 'string') {
      throw invalidMark('Chart mark kind must be a string', ['recipe', 'marks', index, 'kind']);
    }
    const binding = recipe.marks.find(candidate => candidate.definition.kind === kind);
    if (binding === undefined) {
      throw new RetikzChartError({
        code: RetikzChartErrorCode.ProviderDefinitionUnknown,
        message: `Chart recipe "${recipe.chartType}" does not allow mark "${kind}"`,
        details: { path: ['recipe', 'marks', index, 'kind'], kind },
      });
    }

    const override = mark.override === true;
    if (override) {
      const previousIndex = overrideIndices.get(kind);
      if (previousIndex !== undefined) {
        throw invalidMark(`Chart mark "${kind}" can override its semantic group at most once`, [
          'recipe',
          'marks',
          index,
          'override',
        ]);
      }

      overrideIndices.set(kind, index);
    }

    binding.inherit.encodings?.forEach(slot => encodings.add(slot));
    binding.inherit.properties?.forEach(slot => properties.add(slot));
    marks.push({
      kind,
      index,
      override,
      plotMarks: resolveOneMark(source, mark, binding, resolvedEncodings),
    });
  }

  return {
    authoredMarks: marks,
    consumption: { encodings: [...encodings], properties: [...properties] },
  };
};

/**
 * 按 `kind` 合并内建语义图元组与作者侧图元，并为每组分配隔离的默认颜色组
 * @param recipe 配方解析得到的内建语义图元组结果
 * @param authored 作者侧图元的解析结果
 * @returns 合并后的扁平 Plot mark 序列与未命中覆盖目标时产生的告警列表
 * @throws {RetikzChartError} 当内建语义图元 `kind` 为空或重复时抛出
 */
export const resolveChartSemanticMarks = (
  recipe: ChartRecipeResolution,
  authored: ChartMarksResolution,
): ChartSemanticMarksResolution => {
  const semanticIndices = new Map<string, number>();
  const groups = recipe.semanticMarks.map((group, index) => {
    if (group.kind.length === 0) {
      throw invalidMark('Chart semantic mark kind must be non-empty', ['recipe', 'semanticMarks', index, 'kind']);
    }

    if (semanticIndices.has(group.kind)) {
      throw new RetikzChartError({
        code: RetikzChartErrorCode.ResolvePlotInvalid,
        message: `Chart recipe produced duplicate semantic mark kind "${group.kind}"`,
        details: { path: ['recipe', 'semanticMarks', index, 'kind'], kind: group.kind },
      });
    }

    semanticIndices.set(group.kind, index);

    return { kind: group.kind, plotMarks: [...group.plotMarks] };
  });
  const additions: Array<ReadonlyArray<IRPlotMark>> = [];
  const warnings: Array<ChartResolveWarning> = [];

  for (const mark of authored.authoredMarks) {
    if (!mark.override) {
      additions.push(mark.plotMarks);
      continue;
    }

    const semanticIndex = semanticIndices.get(mark.kind);
    if (semanticIndex === undefined) {
      additions.push(mark.plotMarks);
      warnings.push({
        code: ChartWarningCode.MarkOverrideTargetNotFound,
        message: `Chart mark "${mark.kind}" requested override, but the recipe produced no semantic mark group with that kind; the authored mark was appended.`,
        subPath: ['recipe', 'marks', mark.index, 'override'],
      });
      continue;
    }

    groups[semanticIndex] = { kind: mark.kind, plotMarks: [...mark.plotMarks] };
  }

  return {
    marks: [...groups.map(group => group.plotMarks), ...additions].flatMap(withDefaultColorGroup),
    warnings,
  };
};
