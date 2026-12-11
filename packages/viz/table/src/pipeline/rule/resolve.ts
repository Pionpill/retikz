import type {
  SemanticTableCell,
  SemanticTableModel,
  TableCellAppearanceTracePath,
  TableCellPlanSource,
  TableLegendDescriptor,
} from '../../contract';
import { TableCellAppearanceTracePathSchema, TableCellPlanSourceKind } from '../../contract';
import { RetikzTableError } from '../../error';
import { resolveCellVisualScaleRegistry } from '../../providers';
import { resolveCellVisualScale } from '../../providers/encoding';
import type {
  IRTableCellAppearance,
  IRTableCellRule,
  IRTableCellVisualEncoding,
  IRTableFormatterRef,
  IRTablePresentationRef,
} from '../../schemas';
import {
  TableCellAppearanceSchema,
  TableCellContentStyleSchema,
  BuiltinTableCellFormatter,
  TableCellLocation,
  TableCellPayloadKind,
  BuiltinTableCellPresentation,
  TableVisualChannel,
} from '../../schemas';
import { deepFreeze } from '../../shared';
import { cascadeTableCellAppearance } from './cascade';
import { matchesTableCellSelector } from './match';
import type {
  TableCellPlanResolution,
  TablePlanResolution,
  TableCellPlansResolveOptions,
  TableCellAppearanceTrace,
} from './types';

const DEFAULT_SOURCE = { kind: TableCellPlanSourceKind.Default } as const;

const STRUCTURE_SOURCE = { kind: TableCellPlanSourceKind.Structure } as const;

type MutableValuePlan = {
  kind: 'value';
  cellId?: string;
  formatter: IRTableFormatterRef;
  presentation: IRTablePresentationRef;
  appearance: IRTableCellAppearance;
  trace: {
    formatter: TableCellPlanSource;
    presentation: TableCellPlanSource;
    appearance: TableCellAppearanceTrace;
    matchedRuleIndices: Array<number>;
    encodingIds?: Array<string>;
  };
};

type MutableContentPlan = {
  kind: 'content';
  cellId?: string;
  appearance: IRTableCellAppearance;
  trace: { appearance: TableCellAppearanceTrace; matchedRuleIndices: Array<number> };
};

type MutablePlan = MutableValuePlan | MutableContentPlan;

const hasOwnPath = (value: unknown, path: ReadonlyArray<string>): boolean => {
  let current: unknown = value;

  for (const segment of path) {
    if (current === null || typeof current !== 'object' || !Object.hasOwn(current, segment)) return false;
    current = Reflect.get(current, segment);
  }

  return current !== undefined;
};

/** 查找表格默认样式中某个属性路径最终生效的来源层 */
const defaultsSourceOf = (options: TableCellPlansResolveOptions, path: ReadonlyArray<string>): TableCellPlanSource => {
  const layers = options.defaultTable?.layers ?? [];

  for (let index = layers.length - 1; index >= 0; index -= 1) {
    const layer = layers[index];
    if (layer.defaults !== undefined && hasOwnPath(layer.defaults, path)) {
      return { kind: TableCellPlanSourceKind.Defaults, path: layer.path };
    }
  }

  return DEFAULT_SOURCE;
};

/** 递归收集默认外观中的叶字段并写入逐叶溯源记录 */
const traceAppearanceLeaves = (
  value: unknown,
  appearancePath: ReadonlyArray<string>,
  defaultsPath: ReadonlyArray<string>,
  options: TableCellPlansResolveOptions,
  trace: Partial<Record<TableCellAppearanceTracePath, TableCellPlanSource>>,
): void => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    const path = '/' + appearancePath.join('/');
    const parsedPath = TableCellAppearanceTracePathSchema.safeParse(path);
    if (parsedPath.success) trace[parsedPath.data] = defaultsSourceOf(options, defaultsPath);

    return;
  }

  Object.entries(value).forEach(([key, child]) =>
    traceAppearanceLeaves(child, [...appearancePath, key], [...defaultsPath, key], options, trace),
  );
};

/** 根据已解析的表格默认样式构造单元格默认外观及逐叶溯源 */
const styleAppearanceOf = (
  cell: SemanticTableCell,
  options: TableCellPlansResolveOptions,
): Readonly<{ appearance: IRTableCellAppearance; trace: TableCellAppearanceTrace }> => {
  const location = cell.location === TableCellLocation.ColumnHeader ? 'columnHeader' : 'body';
  const defaults = options.defaultTable?.defaults.defaultAppearance?.[location];
  const trace: Partial<Record<TableCellAppearanceTracePath, TableCellPlanSource>> = {};
  const appearance: IRTableCellAppearance = {};

  if (defaults?.background?.fill !== undefined) {
    appearance.background = TableCellAppearanceSchema.shape.background.unwrap().parse({
      fill: defaults.background.fill,
      fillOpacity: defaults.background.fillOpacity ?? 1,
    });
  }

  if (defaults?.content !== undefined) {
    appearance.content = TableCellContentStyleSchema.parse(defaults.content);
  }

  if (defaults?.borders !== undefined) {
    appearance.borders = TableCellAppearanceSchema.shape.borders.unwrap().parse(defaults.borders);
  }

  if (appearance.background !== undefined)
    traceAppearanceLeaves(
      appearance.background,
      ['background'],
      ['defaultAppearance', location, 'background'],
      options,
      trace,
    );

  if (defaults?.background?.fillOpacity === undefined) {
    delete trace['/background/fillOpacity'];
  }

  if (appearance.content !== undefined)
    traceAppearanceLeaves(appearance.content, ['content'], ['defaultAppearance', location, 'content'], options, trace);
  if (appearance.borders !== undefined)
    Object.keys(appearance.borders).forEach(side => {
      const path = `/${['borders', side].join('/')}`;
      const parsedPath = TableCellAppearanceTracePathSchema.safeParse(path);
      if (parsedPath.success) {
        trace[parsedPath.data] = defaultsSourceOf(options, ['defaultAppearance', location, 'borders', side]);
      }
    });

  return { appearance, trace };
};

/** 合并默认样式与结构显式边框以生成单元格初始外观 */
const initialAppearanceOf = (
  cell: SemanticTableCell,
  options: TableCellPlansResolveOptions,
): Readonly<{ appearance: IRTableCellAppearance; trace: TableCellAppearanceTrace }> => {
  const style = styleAppearanceOf(cell, options);
  if (cell.layout.borders === undefined) return deepFreeze(style);

  return cascadeTableCellAppearance(
    style.appearance,
    style.trace,
    { borders: cell.layout.borders as IRTableCellAppearance['borders'] },
    STRUCTURE_SOURCE,
  );
};

/** 为单个规范单元格初始化包含默认值、默认样式与结构声明的计划 */
const initialPlanOf = (cell: SemanticTableCell, options: TableCellPlansResolveOptions): MutablePlan => {
  const initial = initialAppearanceOf(cell, options);
  if (cell.payload.kind === TableCellPayloadKind.Content) {
    return {
      kind: TableCellPayloadKind.Content,
      ...(cell.id === undefined ? {} : { cellId: cell.id }),
      appearance: initial.appearance,
      trace: { appearance: initial.trace, matchedRuleIndices: [] },
    };
  }

  return {
    kind: TableCellPayloadKind.Value,
    ...(cell.id === undefined ? {} : { cellId: cell.id }),
    formatter: structuredClone(cell.payload.formatter ?? { name: BuiltinTableCellFormatter.Identity }),
    presentation: structuredClone(cell.payload.presentation ?? { name: BuiltinTableCellPresentation.Text }),
    appearance: initial.appearance,
    trace: {
      formatter: cell.payload.formatter === undefined ? DEFAULT_SOURCE : STRUCTURE_SOURCE,
      presentation: cell.payload.presentation === undefined ? DEFAULT_SOURCE : STRUCTURE_SOURCE,
      appearance: initial.trace,
      matchedRuleIndices: [],
    },
  };
};

/** 将视觉编码计算出的颜色写入单个标量值单元格计划 */
const applyEncodingColor = (plan: MutableValuePlan, encoding: IRTableCellVisualEncoding, color: string): void => {
  const source = { kind: TableCellPlanSourceKind.Encoding, encodingId: encoding.id } as const;
  if (encoding.channel === TableVisualChannel.BackgroundFill) {
    plan.appearance = {
      ...plan.appearance,
      background: {
        fill: color,
        ...(plan.appearance.background?.fillOpacity === undefined
          ? {}
          : { fillOpacity: plan.appearance.background.fillOpacity }),
      },
    };
    plan.trace.appearance = { ...plan.trace.appearance, '/background/fill': source };
  } else {
    plan.appearance = {
      ...plan.appearance,
      content: {
        ...plan.appearance.content,
        defaults: {
          ...plan.appearance.content?.defaults,
          style: { ...plan.appearance.content?.defaults?.style, color },
        },
      },
    };
    plan.trace.appearance = { ...plan.trace.appearance, '/content/defaults/style/color': source };
  }

  plan.trace.encodingIds ??= [];
  plan.trace.encodingIds.push(encoding.id);
};

/** 按声明顺序将命中的单元格规则叠加到单个单元格计划 */
const applyRule = (plan: MutablePlan, rule: IRTableCellRule, ruleIndex: number, cellLabel: string): void => {
  plan.trace.matchedRuleIndices.push(ruleIndex);
  const source = { kind: TableCellPlanSourceKind.RootRule, ruleIndex } as const;
  if (plan.kind === TableCellPayloadKind.Content) {
    if (rule.formatter !== undefined) {
      throw new RetikzTableError(
        `table: rule ${ruleIndex} matched content Cell ${cellLabel} and cannot override formatter`,
      );
    }

    if (rule.presentation !== undefined) {
      throw new RetikzTableError(
        `table: rule ${ruleIndex} matched content Cell ${cellLabel} and cannot override presentation`,
      );
    }
  } else {
    if (rule.formatter !== undefined) {
      plan.formatter = structuredClone(rule.formatter);
      plan.trace.formatter = source;
    }

    if (rule.presentation !== undefined) {
      plan.presentation = structuredClone(rule.presentation);
      plan.trace.presentation = source;
    }
  }

  if (rule.appearance !== undefined) {
    const cascaded = cascadeTableCellAppearance(plan.appearance, plan.trace.appearance, rule.appearance, source);
    plan.appearance = cascaded.appearance;
    plan.trace.appearance = cascaded.trace;
  }
};

/**
 * 结合默认样式、视觉编码与根级规则解析全部规范单元格的最终计划、编码摘要与图例描述
 *
 * @param model 规范语义表格模型
 * @param options 规则、视觉编码、自定义比例尺、样式调色板及已解析默认样式
 * @returns 已递归冻结的单元格计划、图例描述列表与视觉编码摘要
 * @throws {RetikzTableError} 当规则尝试覆盖直接内容单元格的格式化器或呈现器，或视觉比例尺解析失败时抛出
 */
export const resolveTableCellPlans = (
  model: SemanticTableModel,
  options: TableCellPlansResolveOptions,
): TablePlanResolution => {
  const parsedRules = options.rules ?? [];
  const parsedEncodings = options.encodings ?? [];
  const registry = resolveCellVisualScaleRegistry(options.visualScaleDefinitions);
  const plans = model.cells.map(cell => initialPlanOf(cell, options));
  const legendDescriptors: Array<TableLegendDescriptor> = [];
  const encodingSummaries = parsedEncodings.map(encoding => {
    const selected = model.cells.flatMap((cell, index) =>
      cell.payload.kind === TableCellPayloadKind.Value &&
      cell.payload.value !== null &&
      matchesTableCellSelector(cell, encoding.selector)
        ? [{ cell, index, value: cell.payload.value }]
        : [],
    );
    const resolution = resolveCellVisualScale({
      ref: encoding.scale,
      values: selected.map(candidate => candidate.value),
      context: options.scaleContext,
      registry,
    });
    const cellIndices: Array<number> = [];
    if (resolution !== undefined) {
      selected.forEach(candidate => {
        const color = resolution.of(candidate.value);
        if (color === undefined) return;

        const plan = plans[candidate.index];
        if (plan.kind !== TableCellPayloadKind.Value)
          throw new RetikzTableError('table: internal encoding candidate kind differs');

        applyEncodingColor(plan, encoding, color);
        cellIndices.push(candidate.index);
      });
      if (typeof encoding.legend === 'object') {
        legendDescriptors.push({
          encodingId: encoding.id,
          channel: encoding.channel,
          scaleName: encoding.scale.name,
          ...(encoding.legend.title === undefined ? {} : { title: encoding.legend.title }),
          form: resolution.legendForm,
          domain: [...resolution.domain],
          range: [...resolution.range],
          ...(resolution.edges === undefined ? {} : { edges: [...resolution.edges] }),
        });
      }
    }

    return { id: encoding.id, channel: encoding.channel, scaleName: encoding.scale.name, cellIndices };
  });

  parsedRules.forEach((rule, ruleIndex) => {
    model.cells.forEach((cell, cellIndex) => {
      if (matchesTableCellSelector(cell, rule.selector)) {
        const cellLabel = cell.id === undefined ? `${cell.rowIndex}:${cell.columnIndex}` : `"${cell.id}"`;
        applyRule(plans[cellIndex], rule, ruleIndex, cellLabel);
      }
    });
  });

  return deepFreeze({
    cells: plans satisfies Array<TableCellPlanResolution>,
    legendDescriptors,
    encodings: encodingSummaries,
  });
};
