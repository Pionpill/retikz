import type { ExternalDatasets, DataRecord } from '@retikz/data';
import type { RequireExactlyOne } from '@retikz/foundation';
import type { PlotCompileEnvironment } from '@retikz/plot';
import type { IRPlot, PreparedPlotData, PlotsLoweringOptions, PlotLineageRun } from '@retikz/plot';
import { lowerPlotWithLineage } from '@retikz/plot';
import type { LabelResolverByField } from '@retikz/plot-vanilla';

import { buildPlotAuthoring } from './adapter';
import { RetikzPlotReactError } from './error';
import type { PlotProps } from './Plot';

/** `<Plot>` 属性解析后的完整下沉输入 */
export type PlotAuthoringResolution = Readonly<{
  /** 规范 `IRPlot` 根节点 */
  spec: IRPlot;

  /** 将绘图描述下沉为 Core 图元时的运行时选项 */
  lowerOptions: PlotsLoweringOptions;
}> &
  RequireExactlyOne<{
    /** 传给 Plot 下沉阶段的外部行数据集 */
    readonly datasets: ExternalDatasets;
    /** 与 `spec` 匹配的已完成数据计算结果 */
    readonly preparedData: PreparedPlotData;
  }>;

/** `resolvePlotAuthoring` 的可选嵌入与默认数据引用配置 */
export type PlotAuthoringResolveOptions = Readonly<{
  /** 是否处于嵌入式 Plot 渲染模式 */
  embedded?: boolean;
  /** 组合 DSL 缺省时使用的稳定数据引用名 */
  defaultDataReference?: string;
}>;

/** 组合 DSL 内部固定的数据集名（用户不可见） */
const DSL_DATA_REF = '__plot';

const embeddedDataRefs = new WeakMap<Array<DataRecord>, string>();

let embeddedDataRefSeed = 0;

const getOrCreateEmbeddedDataReference = (rows: Array<DataRecord>): string => {
  const existing = embeddedDataRefs.get(rows);
  if (existing !== undefined) return existing;

  const next = `${DSL_DATA_REF}_${embeddedDataRefSeed}`;
  embeddedDataRefSeed += 1;
  embeddedDataRefs.set(rows, next);

  return next;
};

const lowerPlotOptionsOf = (
  props: PlotProps,
  effectiveDatasetFieldMaps: PlotsLoweringOptions['datasetFieldMaps'],
  collectedResolveLabel: LabelResolverByField | undefined,
): PlotsLoweringOptions => {
  const {
    layout,
    definitions,
    implementations,
    provenance,
    datumProvenance,
    datumIdField,
    validateData,
    resolveField,
    resolveLabel,
    invalid,
    colorSchemes,
    anchorIdGenerators,
  } = props;

  // 显式 resolver 覆盖从 mark children 收集的同名 resolver
  const mergedResolveLabel =
    collectedResolveLabel !== undefined || resolveLabel !== undefined
      ? { ...collectedResolveLabel, ...resolveLabel }
      : undefined;

  return {
    layout,
    definitions,
    implementations,
    provenance,
    datumProvenance,
    datumIdField,
    datasetFieldMaps: effectiveDatasetFieldMaps,
    validateData,
    resolveField,
    resolveLabel: mergedResolveLabel,
    invalid,
    colorSchemes,
    anchorIdGenerators,
  };
};

/** 将 React spec 入口的显式展示覆盖装配到 Plot Source IR */
const applyPlotPropsToSpec = (
  spec: IRPlot,
  props: Pick<IRPlot, 'width' | 'height' | 'defaultPlot' | 'plotRules' | 'dataExecution'>,
): IRPlot => {
  if (spec.dataExecution !== undefined && props.dataExecution !== undefined)
    throw new RetikzPlotReactError('Plot dataExecution is declared in both spec and root props');

  const width = spec.width === undefined && props.width !== undefined ? props.width : undefined;
  const height = spec.height === undefined && props.height !== undefined ? props.height : undefined;
  if (
    width === undefined &&
    height === undefined &&
    props.defaultPlot === undefined &&
    props.plotRules === undefined &&
    props.dataExecution === undefined
  ) {
    return spec;
  }

  return {
    ...spec,
    ...(width === undefined ? {} : { width }),
    ...(height === undefined ? {} : { height }),
    ...(props.defaultPlot === undefined ? {} : { defaultPlot: props.defaultPlot }),
    ...(props.plotRules === undefined ? {} : { plotRules: props.plotRules }),
    ...(props.dataExecution === undefined ? {} : { dataExecution: props.dataExecution }),
  };
};

/**
 * 将 `<Plot>` 组件属性解析为下沉阶段所需的规范 IR、数据输入与运行时选项
 * @param props `<Plot>` 组件属性（`spec` 入口或组合 DSL 入口）
 * @param options 可选的嵌入模式与默认数据引用配置
 * @returns 解析后的 `PlotAuthoringResolution`
 * @throws {RetikzPlotReactError} `spec` 与根属性重复声明 `dataExecution` 时抛出
 */
export const resolvePlotAuthoring = (
  props: PlotProps,
  options: PlotAuthoringResolveOptions = {},
): PlotAuthoringResolution => {
  const dataRef = !props.spec
    ? (props.dataRef ??
      options.defaultDataReference ??
      (options.embedded && props.id !== undefined
        ? props.id
        : options.embedded
          ? getOrCreateEmbeddedDataReference(props.rows)
          : DSL_DATA_REF))
    : DSL_DATA_REF;
  let spec: IRPlot;
  let datasets: ExternalDatasets;
  let effectiveDatasetFieldMaps = props.datasetFieldMaps;

  // JSX 入口显式交付运行时回调；spec 入口由 props.resolveLabel 提供
  let collectedResolveLabel: LabelResolverByField | undefined;
  if (props.spec) {
    spec = applyPlotPropsToSpec(props.spec, props);
    datasets = props.datasets ?? {};
  } else {
    // DSL 入口：model 经 buildPlotAuthoring 注入 data.model 并改走按字段类型派生（省略自动位置比例尺绑定，
    // 否则 temporal/nominal 字段无法派生 time/band），同时将扁平 fieldMap 映射到当前数据集名
    const authoring = buildPlotAuthoring(props.children, dataRef, {
      id: props.id,
      width: props.width,
      height: props.height,
      coordinate: props.coordinate,
      composition: props.composition,
      model: props.model,
      defaultPlot: props.defaultPlot,
      plotRules: props.plotRules,
      transforms: props.dataTransforms,
      dataExecution: props.dataExecution,
      markTransformShortcuts: props.markTransformShortcuts,
    });
    spec = authoring.spec;
    collectedResolveLabel = authoring.runtime.resolveLabel;
    datasets = { [dataRef]: props.rows };
    if (props.fieldMap) effectiveDatasetFieldMaps = { [dataRef]: props.fieldMap };
  }

  return {
    spec,
    ...(props.preparedData === undefined ? { datasets } : { preparedData: props.preparedData }),
    lowerOptions: lowerPlotOptionsOf(props, effectiveDatasetFieldMaps, collectedResolveLabel),
  };
};

/**
 * 根据 `<Plot>` 属性与指定编译环境同步计算图元血缘产物
 * @param props `<Plot>` 组件属性
 * @param options 嵌入标记与独立下沉所用的 Core 编译环境
 * @returns 图元血缘结果；当 `props.lineage === false` 时返回 `undefined`
 */
export const compilePlotLineageFromProps = (
  props: PlotProps,
  options: { embedded?: boolean; environment: PlotCompileEnvironment },
): PlotLineageRun | undefined => {
  if (props.lineage === false) return undefined;

  const { spec, datasets, preparedData, lowerOptions } = resolvePlotAuthoring(props, options);

  return lowerPlotWithLineage(
    spec,
    datasets ?? {},
    {
      ...lowerOptions,
      environment: options.environment,
      lineage: props.lineage ?? {},
      hostLineageMetadata: props.hostLineageMetadata,
    },
    preparedData,
  ).lineage;
};
