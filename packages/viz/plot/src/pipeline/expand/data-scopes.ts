import type { DataLineageOptions, DataLineageRun, DataTransformResult, DataView, ExternalDatasets } from '@retikz/data';
import {
  applyTransformsToDataView,
  createDataView,
  assertAllValuesValid,
  assertBoundData,
  assertFieldOrders,
  resolveDataExecution,
  tagSourceIndex,
} from '@retikz/data';

import type { PreparedPlotData, ProvenanceContext } from '../../contract';
import { RetikzPlotError } from '../../error';
import { createFieldCollector } from '../../providers';
import { isSingleMark, resolvePlotDataExecution } from '../../resolve';
import { resolveComposition, resolveFacetPanels } from '../../resolve/composition';
import type { MarkDataView } from '../../resolve/coordinate';
import { collectMarkFields } from '../../resolve/mark';
import type { IRPlot, IRPlotMark } from '../../schemas';
import { applyMarkTransforms, preparePlotRegistries, prepareRows } from './data';
import { plotMarkTransformsOf } from './preparation';
import type { PlotsLoweringOptions } from './types';

/** 一个作用域内单个图元的确定数据与可选事件 */
type PlotMarkDataResult = { markDataView: MarkDataView; lineage?: DataLineageRun };

/** 在同步调用中解析数据及局部变换，不构造几何或启动协调器 */
export const resolvePlotDataScopes = (
  node: IRPlot,
  datasets: ExternalDatasets,
  options: PlotsLoweringOptions,
  lineageOptions?: DataLineageOptions,
  preparedData?: PreparedPlotData,
) => {
  if (preparedData === undefined && !Object.hasOwn(datasets, node.data.reference)) {
    throw new RetikzPlotError(`plot: dataset "${node.data.reference}" not found in provided datasets`);
  }

  if (preparedData === undefined) {
    for (const scope of ['root', 'marks'] as const) {
      const declarations = scope === 'root' ? (node.transform ?? []) : node.marks.flatMap(plotMarkTransformsOf);
      const execution = resolvePlotDataExecution(node.dataExecution, scope);
      for (const declaration of declarations) {
        if (resolveDataExecution(undefined, execution, declaration.dataExecution).mode !== 'builtin')
          throw new RetikzPlotError('Plot external/hybrid transforms require the async preparation entry');
      }
    }
  } else if (preparedData.marks.length !== node.marks.length) {
    throw new RetikzPlotError('Plot prepared mark scopes do not match the current source');
  }

  // provenance 总开关：provenance / datumProvenance / datumIdField 任一开即启用（后两者蕴含 provenance）；
  // 全关 → undefined；下游不写 provenance id/meta。
  const provenanceEnabled =
    options.provenance === true || options.datumProvenance === true || options.datumIdField !== undefined;
  const provenance: ProvenanceContext | undefined = provenanceEnabled
    ? {
        plotId: node.id,
        dataReference: node.data.reference,
        datumProvenance: options.datumProvenance ?? false,
        datumIdField: options.datumIdField,
      }
    : undefined;

  // 取数：provenance 开时先打源序标记（symbol 键，跨 transform 存活，供 sourceIndex 回指），再过 transform 管线
  const ingested =
    preparedData?.root.rows ??
    (provenance ? tagSourceIndex(datasets[node.data.reference]) : datasets[node.data.reference]);

  // datasetFieldMaps 校验 + 用户源字段类型解析（strict）+ ingest 恒归一化。与 locator 共用 prepareRows 保 parity。
  // 接入类型 Map 用于 coercion，规范视图以完整 model 为事实源；归一化置于 transform 前、无论有无 model 都跑（恒 canonical）。
  const preparedRootView =
    preparedData === undefined ? undefined : createDataView(preparedData.root.rows, preparedData.root.model);
  const {
    dataView: normalizedDataView,
    fieldTypeMap,
    normalized,
    transformRegistry,
    transformContext,
    scaleRegistry,
    markRegistry,
    positionAdjustmentRegistry,
    fieldOrderRegistry,
  } = preparedRootView === undefined
    ? prepareRows(node, datasets, options, ingested)
    : {
        ...preparePlotRegistries(options),
        dataView: preparedRootView,
        fieldTypeMap: undefined,
        normalized: preparedRootView.rows,
      };

  assertFieldOrders(node.data.model, fieldOrderRegistry);

  // scheme 解析器：内置 scheme + options.colorSchemes；channel scale 取色 / legend ramp 共用。

  if (fieldTypeMap !== undefined && options.validateData) {
    const sampleRows = typeof options.validateData === 'object' ? (options.validateData.sampleRows ?? 100) : 100;
    assertBoundData(normalized, fieldTypeMap, sampleRows);
  }

  // invalid:'error'：transform 之前对 spec 参与字段（= fieldTypeMap 键）全量校验，遇任一非法 / 缺失 fail-loud；
  //   置于 transform 前 → 错误定位到原始源字段、不被 transform 改写干扰。默认 'skip' 不校验（哨兵留给下游跳）。
  if (fieldTypeMap !== undefined && options.invalid === 'error') {
    assertAllValuesValid(normalized, fieldTypeMap);
  }

  const rootTransformResult =
    preparedData !== undefined
      ? { dataView: normalizedDataView, lineage: preparedData.root.lineage ?? { events: [] } }
      : applyTransformsToDataView(
          normalizedDataView,
          node.transform?.map(declaration => declaration.operation),
          {
            provenance: lineageOptions !== undefined,
            registry: transformRegistry,
            context: transformContext,
            lineage: lineageOptions,
          },
        );
  const rootDataView = rootTransformResult.dataView;

  /** 在一个明确DataView scope内执行一次mark-local transform并保留可选lineage */
  const transformMarkData = (
    mark: IRPlotMark,
    markIndex: number,
    inputDataView: DataView,
    prepared?: DataTransformResult,
  ): PlotMarkDataResult => {
    if (isSingleMark(mark, { registry: markRegistry }))
      return { markDataView: { markIndex, mark, dataView: inputDataView }, lineage: undefined };
    if (prepared !== undefined)
      return {
        markDataView: {
          markIndex,
          mark,
          dataView: createDataView(prepared.rows, prepared.model),
        },
        ...(prepared.lineage === undefined ? {} : { lineage: prepared.lineage }),
      };

    const transform = plotMarkTransformsOf(mark).map(declaration => declaration.operation);
    if (lineageOptions === undefined || transform.length === 0) {
      return {
        markDataView: {
          markIndex,
          mark,
          dataView: applyMarkTransforms(mark, inputDataView, {
            registry: transformRegistry,
            context: transformContext,
          }),
        },
        ...(lineageOptions !== undefined ? { lineage: { events: [] } satisfies DataLineageRun } : {}),
      };
    }

    const result = applyTransformsToDataView(inputDataView, transform, {
      provenance: true,
      registry: transformRegistry,
      context: transformContext,
      lineage: lineageOptions,
    });

    return {
      markDataView: { markIndex, mark, dataView: result.dataView },
      lineage: result.lineage,
    };
  };

  /** 校验最终逻辑模型中的字段依赖，允许字段内的缺失值但拒绝已移除字段 */
  const resolveMarkTransform = (
    mark: IRPlotMark,
    markIndex: number,
    inputDataView: DataView,
    prepared?: DataTransformResult,
  ): PlotMarkDataResult => {
    const result = transformMarkData(mark, markIndex, inputDataView, prepared);
    const fields = new Set<string>();
    collectMarkFields(mark, createFieldCollector(fields), { registry: markRegistry });
    const available = new Set(result.markDataView.dataView.model.map(field => field.name));
    for (const field of fields) {
      if (!available.has(field)) {
        throw new RetikzPlotError(`Mark ${markIndex} references field "${field}" absent from its final data model`);
      }
    }
    return result;
  };

  const rootMarkResults = node.marks.map((mark, markIndex) =>
    resolveMarkTransform(mark, markIndex, rootDataView, preparedData?.marks[markIndex]),
  );

  return {
    rootDataView,
    rootTransformResult,
    rootMarkResults,
    resolveMarkTransform,
    provenance,
    scaleRegistry,
    fieldOrderRegistry,
    markRegistry,
    positionAdjustmentRegistry,
  };
};

/** 同步准备可复用于绘制和 lineage 的数据结果；外部执行仍走异步准备入口 */
export const preparePlotLineageData = (
  node: IRPlot,
  datasets: ExternalDatasets,
  options: PlotsLoweringOptions,
  lineage: DataLineageOptions,
): PreparedPlotData => {
  const { rootDataView, rootTransformResult, rootMarkResults, resolveMarkTransform, markRegistry } =
    resolvePlotDataScopes(node, datasets, options, lineage);
  const composition = resolveComposition(node);
  const reserved = new Set(composition.coordinateScopes.scopes.map(scope => scope.id));
  const panels = composition.facets.flatMap(facet => resolveFacetPanels(facet, rootDataView.rows, reserved));
  const asResult = (result: PlotMarkDataResult): DataTransformResult | undefined => {
    if (isSingleMark(result.markDataView.mark, { registry: markRegistry })) return undefined;
    const { rows, model } = result.markDataView.dataView;
    return { rows, model, ...(result.lineage === undefined ? {} : { lineage: result.lineage }) };
  };
  return {
    root: { rows: rootDataView.rows, model: rootDataView.model, lineage: rootTransformResult.lineage },
    marks: rootMarkResults.map(asResult),
    panels: panels.map(panel => {
      const view = createDataView(panel.rows, rootDataView.model);
      return node.marks.map((mark, index) => asResult(resolveMarkTransform(mark, index, view)));
    }),
  };
};
