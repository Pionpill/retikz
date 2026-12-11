import type { DataSourceIdentity, ExternalDatasets, DataRecord, IRDataTransformDeclaration } from '@retikz/data';
import { resolveFieldPath } from '@retikz/data';
import type { JsonValue } from '@retikz/foundation';

import type {
  PlotDatumLineage,
  PlotHostLineageMetadata,
  PlotLineageAnchorResolution,
  PlotLineageLocator,
  PlotLineageLowerResult,
  PlotLineageOptions,
  PlotMarkDataLineage,
  PlotMarkLineage,
  PlotLineageRun,
  PlotRowValueOptions,
  PlotScaleLineage,
  PlotSeriesLineage,
  PreparedPlotData,
} from '../contract';
import { RetikzPlotError } from '../error';
import { MARK_REGISTRY } from '../providers';
import { isSingleMark } from '../resolve';
import { resolvePlotLineageOptions } from '../resolve/lineage';
import type { IRPlot, IRPlotMark, IRPlotScaleOperation } from '../schemas';
import { CoordinateArrangementKind } from '../schemas';
import type { PlotDataArtifact } from './expand/lower';
import type { PlotStandaloneOptions } from './expand/standalone';
import { lowerStandalonePlot } from './expand/standalone';
import { buildPlotLocatorFromDataArtifact } from './locator';

/** `lowerPlotWithLineage` 与 `createPlotLineageLocator` 的运行时选项 */
export type PlotLineageLowerOptions = PlotStandaloneOptions & {
  /** Plot 溯源采集开关；设为 `false` 时关闭全部可选摘要，仅返回最小骨架 */
  lineage?: false | PlotLineageOptions;
  /** 宿主传入的可序列化溯源元数据 */
  hostLineageMetadata?: PlotHostLineageMetadata;
};

/** 把任意值裁剪成 JSON-safe metadata */
const toJsonValue = (value: unknown): JsonValue | undefined => {
  if (value === undefined) return undefined;
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    return value;
  if (Array.isArray(value)) {
    const values = value.map(item => toJsonValue(item)).filter((item): item is JsonValue => item !== undefined);
    return values;
  }

  if (typeof value === 'object') {
    const out: Record<string, JsonValue> = {};

    for (const [key, item] of Object.entries(value)) {
      const json = toJsonValue(item);
      if (json !== undefined) out[key] = json;
    }

    return out;
  }

  return String(value);
};

/** 编码中的 JSON 值与尚未物化的可选字段 */
type EncodingValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ReadonlyArray<EncodingValue>
  | { [key: string]: EncodingValue };

/** 按已校验的编码目标路径记录字段；固定属性不建立数据 lineage */
const markEncodingFields = (mark: IRPlotMark): PlotMarkLineage['encoding'] => {
  const out: NonNullable<PlotMarkLineage['encoding']> = [];
  const visit = (binding: EncodingValue, channel: string): void => {
    if (typeof binding === 'string') {
      out.push({ channel, field: binding });
      return;
    }
    if (binding === undefined || binding === null || typeof binding !== 'object') return;
    if (!Array.isArray(binding) && ('value' in binding || 'edge' in binding)) return;
    if (!Array.isArray(binding) && 'field' in binding) {
      out.push({
        channel,
        field: binding.field as string,
        ...('scale' in binding ? { scale: binding.scale as string } : {}),
      });
      return;
    }
    for (const [target, value] of Object.entries(binding)) visit(value, `${channel}.${target}`);
  };
  for (const [target, binding] of Object.entries(mark.encodings ?? {})) visit(binding, target);
  return out;
};

/** 取 operation kind 列表 */
const operationKindsOf = (operations: Array<IRDataTransformDeclaration> | undefined): Array<string> =>
  operations?.map(declaration => declaration.operation.kind) ?? [];

/** 按字段白名单裁剪 mark rows */
const sampleRows = (rows: Array<DataRecord>, options: PlotRowValueOptions): Array<DataRecord> =>
  rows.slice(0, options.maxRows).map(row => {
    const out: DataRecord = {};
    for (const field of options.fields) out[field] = resolveFieldPath(row, field);
    return out;
  });

/** 按开关透传宿主 metadata */
const hostMetadataOf = (
  options: false | NonNullable<PlotLineageOptions['hostMetadata']>,
  metadata: PlotHostLineageMetadata | undefined,
): PlotHostLineageMetadata | undefined => {
  if (options === false || metadata === undefined) return undefined;

  const out: PlotHostLineageMetadata = {};
  if (options.query) {
    if (metadata.queryId !== undefined) out.queryId = metadata.queryId;
    if (metadata.datasetVersion !== undefined) out.datasetVersion = metadata.datasetVersion;
  }

  if (options.ai?.planReference && metadata.aiPlanId !== undefined) out.aiPlanId = metadata.aiPlanId;
  if (options.ai?.promptReference && metadata.promptHash !== undefined) out.promptHash = metadata.promptHash;
  if (options.permission && metadata.permissionPolicyId !== undefined)
    out.permissionPolicyId = metadata.permissionPolicyId;
  if (options.extra && metadata.extra !== undefined) out.extra = metadata.extra;

  return Object.keys(out).length === 0 ? undefined : out;
};

/** 生成 layout lineage 摘要 */
const layoutLineageOf = (spec: IRPlot): NonNullable<PlotLineageLowerResult['lineage']['layout']> => {
  const composition = spec.composition as
    | {
        views?: Array<{ id?: unknown }>;
        arrangements?: Array<{ kind?: unknown; id?: unknown; view?: unknown; tracks?: Array<unknown> }>;
      }
    | undefined;
  const coordinateViews = composition?.views?.map(view => view.id).filter((id): id is string => typeof id === 'string');
  const facets = composition?.arrangements
    ?.filter(arrangement => arrangement.kind === CoordinateArrangementKind.Facet)
    .flatMap(arrangement =>
      typeof arrangement.id === 'string' && typeof arrangement.view === 'string'
        ? [{ id: arrangement.id, view: arrangement.view }]
        : [],
    );
  const tracks = composition?.arrangements
    ?.filter(arrangement => arrangement.kind === CoordinateArrangementKind.Tracks)
    .flatMap(arrangement =>
      typeof arrangement.id === 'string' && Array.isArray(arrangement.tracks)
        ? [{ id: arrangement.id, count: arrangement.tracks.length }]
        : [],
    );

  return {
    coordinateType: spec.coordinate?.type,
    hasComposition: spec.composition !== undefined,
    ...(coordinateViews !== undefined && coordinateViews.length > 0 ? { coordinateViews } : {}),
    ...(facets !== undefined && facets.length > 0 ? { facets } : {}),
    ...(tracks !== undefined && tracks.length > 0 ? { tracks } : {}),
  };
};

/** 从坐标配置推断位置 channel 绑定的 scale */
const coordinateScaleNameOf = (spec: IRPlot, channel: string): string | undefined => {
  const coordinate = spec.coordinate as Record<string, unknown> | undefined;
  const value = channel.startsWith('position.') ? coordinate?.[channel.slice('position.'.length)] : undefined;
  return typeof value === 'string' ? value : undefined;
};

/** 收集使用指定 scale 的 mark channel */
const scaleChannelsOf = (spec: IRPlot, scaleName: string): NonNullable<PlotScaleLineage['channels']> =>
  spec.marks.flatMap((mark, markIndex) =>
    (markEncodingFields(mark) ?? [])
      .filter(binding => (binding.scale ?? coordinateScaleNameOf(spec, binding.channel)) === scaleName)
      .map(binding => ({
        markIndex,
        channel: binding.channel,
        field: binding.field,
      })),
  );

/** 生成 scale lineage 摘要 */
const scaleLineageOf = (spec: IRPlot, scales: Array<IRPlotScaleOperation> | undefined): Array<PlotScaleLineage> =>
  (scales ?? []).map(scale => {
    const record = scale as { name?: unknown; type?: unknown; domain?: unknown; range?: unknown };
    const name = typeof record.name === 'string' ? record.name : '';
    const domain = toJsonValue(record.domain);
    const range = toJsonValue(record.range);
    const channels = scaleChannelsOf(spec, name);

    return {
      name,
      type: typeof record.type === 'string' ? record.type : '',
      ...(domain !== undefined ? { domain } : {}),
      ...(range !== undefined ? { range } : {}),
      ...(channels.length > 0 ? { channels } : {}),
    };
  });

/** 从 locator meta 生成 datum source identity */
const sourceIdentityOfMeta = (meta: Record<string, unknown>): DataSourceIdentity | undefined => {
  const sourceIndices = meta.sourceIndices;
  if (Array.isArray(sourceIndices) && sourceIndices.every((value): value is number => typeof value === 'number')) {
    const visible = sourceIndices.slice(0, 20);
    return {
      mode: 'summary',
      count: sourceIndices.length,
      indices: visible,
      truncated: visible.length < sourceIndices.length,
    };
  }

  const sourceIndex = meta.sourceIndex;

  return typeof sourceIndex === 'number'
    ? { mode: 'summary', count: 1, indices: [sourceIndex], truncated: false }
    : undefined;
};

/** 用 plot spec 与数据集生成 runtime-only lineage artifact */
const buildPlotLineage = (
  spec: IRPlot,
  options: Pick<PlotLineageLowerOptions, 'lineage' | 'hostLineageMetadata'>,
  dataArtifact: Pick<PlotDataArtifact, 'rootLineage' | 'markLineages' | 'markDataViews' | 'rootDataView'>,
): PlotLineageLowerResult['lineage'] => {
  const lineageOptions = resolvePlotLineageOptions(options.lineage);
  const rootLineage = dataArtifact.rootLineage;
  const markLineages = dataArtifact.markLineages;
  if (rootLineage === undefined || markLineages === undefined) {
    throw new RetikzPlotError('plot lineage: lowering data artifact is missing lineage events');
  }

  const rootKinds = operationKindsOf(spec.transform);
  const markData: Array<PlotMarkDataLineage> = [];
  const marks: Array<PlotMarkLineage> = [];
  const hostMetadata =
    lineageOptions.hostMetadata === false
      ? undefined
      : hostMetadataOf(lineageOptions.hostMetadata, options.hostLineageMetadata);

  spec.marks.forEach((mark, markIndex) => {
    if (isSingleMark(mark, { registry: MARK_REGISTRY })) {
      marks.push({
        markIndex,
        markType: mark.type,
        ...(lineageOptions.markIdentity && mark.id !== undefined ? { markId: mark.id } : {}),
      });
      return;
    }
    const transform = mark.transforms;
    markData.push({ markIndex, events: markLineages[markIndex]?.events ?? [] });

    const markLineage: PlotMarkLineage = {
      markIndex,
      markType: mark.type,
    };
    const markId = (mark as { id?: unknown }).id;
    if (lineageOptions.markIdentity && typeof markId === 'string') markLineage.markId = markId;
    if (lineageOptions.markEncoding) markLineage.encoding = markEncodingFields(mark);
    if (lineageOptions.transformScopes) {
      markLineage.transformScope = { root: rootKinds, mark: operationKindsOf(transform) };
    }

    if (lineageOptions.rowValues !== false) {
      const markRows =
        dataArtifact.markDataViews.find(markDataView => markDataView.markIndex === markIndex)?.dataView.rows ??
        dataArtifact.rootDataView.rows;
      markLineage.rowValues = sampleRows(markRows, lineageOptions.rowValues);
    }

    marks.push(markLineage);
  });

  return {
    ...(spec.id !== undefined ? { plotId: spec.id } : {}),
    dataReference: spec.data.reference,
    data: { root: rootLineage, marks: markData },
    marks,
    ...(lineageOptions.scaleMappings ? { scales: scaleLineageOf(spec, spec.scales) } : {}),
    ...(lineageOptions.layoutContext ? { layout: layoutLineageOf(spec) } : {}),
    ...(hostMetadata !== undefined ? { hostMetadata } : {}),
  };
};

/**
 * 从已完成的数据准备结果中读取数据变换事件与行样本，构建 Plot 溯源产物
 * @param spec Plot IR 节点
 * @param prepared 与本次绘制共享的已准备数据结果
 * @param options 溯源采集开关与宿主元数据
 * @returns 完整的 Plot 溯源记录
 */
export const readPreparedPlotLineage = (
  spec: IRPlot,
  prepared: PreparedPlotData,
  options: Pick<PlotLineageLowerOptions, 'lineage' | 'hostLineageMetadata'>,
): PlotLineageRun => {
  const isFaceted = spec.composition?.arrangements?.some(arrangement => arrangement.kind === 'facet') === true;
  const rootDataView = prepared.root;
  const markLineages = spec.marks.map((_, index) => ({
    events: isFaceted
      ? prepared.panels.flatMap(panel => panel[index]?.lineage?.events ?? [])
      : (prepared.marks[index]?.lineage?.events ?? []),
  }));
  const sampling = options.lineage && options.lineage.rowValues;
  const markDataViews = !sampling
    ? []
    : spec.marks.map((mark, markIndex) => {
        const result = prepared.marks[markIndex] ?? prepared.root;
        if (!isFaceted) return { mark, markIndex, dataView: result };
        const rows: Array<DataRecord> = [];
        for (const panel of prepared.panels) {
          const source = panel[markIndex]?.rows;
          if (source !== undefined)
            for (const row of source) {
              rows.push(row);
              if (rows.length >= sampling.maxRows) break;
            }
          if (rows.length >= sampling.maxRows) break;
        }
        return { mark, markIndex, dataView: { rows, model: result.model } };
      });
  return buildPlotLineage(spec, options, {
    rootDataView,
    rootLineage: prepared.root.lineage ?? { events: [] },
    markLineages,
    markDataViews,
  });
};

/**
 * 下沉单个 Plot IR 节点并同步生成运行时溯源记录
 * @param spec Plot IR 节点
 * @param datasets 外部数据集映射表
 * @param options 布局、扩展定义、主题与溯源选项
 * @param preparedData 可选的已准备数据结果；传入时跳过重复数据变换
 * @returns 包含下沉生成的 Core IR 子节点与完整溯源记录的结果
 */
export const lowerPlotWithLineage = (
  spec: IRPlot,
  datasets: ExternalDatasets,
  options: PlotLineageLowerOptions,
  preparedData?: PreparedPlotData,
): PlotLineageLowerResult => {
  const lineageOptions = resolvePlotLineageOptions(options.lineage);
  const lowered = lowerStandalonePlot(spec, datasets, options, lineageOptions.data, preparedData);
  return { children: [lowered.child], lineage: buildPlotLineage(spec, options, lowered.dataArtifact) };
};

/**
 * 创建同时解析场景锚点与数据溯源信息的 Plot 定位器
 * @param spec Plot IR 节点
 * @param datasets 外部数据集映射表
 * @param options 布局、扩展定义、主题与溯源选项
 * @returns 支持按数据项、系列值或点路径地址查询锚点与溯源信息的定位器
 */
export const createPlotLineageLocator = (
  spec: IRPlot,
  datasets: ExternalDatasets,
  options: PlotLineageLowerOptions,
): PlotLineageLocator => {
  const lineageOptions = resolvePlotLineageOptions(options.lineage);
  const lowered = lowerStandalonePlot(
    spec,
    datasets,
    { ...options, provenance: true, datumProvenance: true },
    lineageOptions.data,
  );
  const locator = buildPlotLocatorFromDataArtifact(spec, options, lowered);
  const lineage = buildPlotLineage(spec, options, lowered.dataArtifact);

  const withLocatorAnchor = <T extends PlotDatumLineage | PlotSeriesLineage>(
    value: T,
    address: string,
    anchor: NonNullable<ReturnType<typeof locator.datum>>,
  ): T => {
    if (!lineageOptions.locatorAnchors) return value;
    return { ...value, locatorAnchor: { address, anchor } };
  };

  const wrapDatum = (
    address: string,
    anchor: ReturnType<typeof locator.datum> | null,
  ): PlotLineageAnchorResolution | null => {
    if (anchor === null) return null;

    const meta = anchor.meta as Record<string, unknown>;
    if (typeof meta.markIndex !== 'number' || typeof meta.transformedIndex !== 'number') return null;

    const datumLineage: PlotDatumLineage = {
      queryKind: 'datum',
      markIndex: meta.markIndex,
      transformedIndex: meta.transformedIndex,
      sourceIdentity: sourceIdentityOfMeta(meta),
      mark: lineage.marks.find(mark => mark.markIndex === meta.markIndex),
    };

    return { anchor, lineage: withLocatorAnchor(datumLineage, address, anchor) };
  };

  const wrapSeries = (
    address: string,
    seriesValue: string | number,
    anchor: ReturnType<typeof locator.series> | null,
  ): PlotLineageAnchorResolution | null => {
    if (anchor === null) return null;

    const markIndex = anchor.meta.markIndex;
    const seriesLineage: PlotSeriesLineage = {
      queryKind: 'series',
      ...(typeof markIndex === 'number'
        ? { markIndex, mark: lineage.marks.find(mark => mark.markIndex === markIndex) }
        : {}),
      seriesValue,
    };

    return { anchor, lineage: withLocatorAnchor(seriesLineage, address, anchor) };
  };

  const prefix = spec.id === undefined ? '' : `${spec.id}.`;

  const seriesValueOfAddress = (address: string): string | undefined => {
    const parts = address.split('.');
    const rest = spec.id !== undefined && parts[0] === spec.id ? parts.slice(1) : parts;
    return rest.length === 2 && rest[0] === 'series' ? rest[1] : undefined;
  };

  return {
    datum: (transformedIndex, locatorOptions) =>
      wrapDatum(`${prefix}datum.${transformedIndex}`, locator.datum(transformedIndex, locatorOptions)),
    series: (value, locatorOptions) =>
      wrapSeries(`${prefix}series.${String(value)}`, value, locator.series(value, locatorOptions)),
    resolve: address => {
      const seriesValue = seriesValueOfAddress(address);
      return seriesValue === undefined
        ? wrapDatum(address, locator.resolve(address))
        : wrapSeries(address, seriesValue, locator.resolve(address));
    },
  };
};
