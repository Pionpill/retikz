import { RetikzDataError } from '../error';
import { resolveFieldPath } from '../model';
import type { DataRecord } from '../shared';
import type {
  DataLineageEvent,
  DataLineageOptions,
  DataLineageRecorder,
  DataLineageRun,
  DataSourceIdentity,
  DataSourceIdentityOptions,
  DataValueSampleOptions,
} from './contract';
import { DataSourceIdentityMode } from './contract';
import { readSourceIndicesOf } from './source';

const DEFAULT_SOURCE_IDENTITY_LIMIT = 20;

/**
 * data lineage recorder 的归一化消费选项
 * @description 已补齐公开开关默认值，并把需要记录 row 值的选项收敛为显式白名单形态
 */
type CanonicalDataLineageOptions = {
  /** sourceIndex / sourceIndices 摘要策略；false 表示不记录来源索引 */
  sourceIdentity: false | Required<DataSourceIdentityOptions>;
  /** 是否记录 transform step 摘要事件 */
  transformSteps: boolean;
  /** 是否记录字段输入 / 输出流向事件 */
  fieldFlow: boolean;
  /** 是否记录 reducer 操作摘要事件 */
  reducerOperations: boolean;
  /** 是否记录 selector 操作摘要事件 */
  selectorOperations: boolean;
  /** transform 前后 row 样本白名单；false 表示不记录行值 */
  rowSamples: false | DataValueSampleOptions;
  /** reducer / selector 诊断详情白名单；false 表示不记录候选行值 */
  calculationDetails: false | DataValueSampleOptions;
  /** 可选的流式事件消费回调 */
  sink?: (event: DataLineageEvent) => void;
  /** 是否在返回的 lineage run 中保留事件数组 */
  retainEvents: boolean;
};

/** 校验 sample 类开关，避免省略字段后记录整行 */
const resolveDataSampleOptions = (
  value: false | DataValueSampleOptions | undefined,
  label: string,
): false | DataValueSampleOptions => {
  if (value === undefined || value === false) return false;
  if (!Number.isInteger(value.maxRows) || value.maxRows < 1) {
    throw new RetikzDataError(`data lineage: ${label}.maxRows must be a positive integer`);
  }

  if (value.fields.length === 0) {
    throw new RetikzDataError(`data lineage: ${label}.fields must be a non-empty field whitelist`);
  }

  value.fields.forEach((field, index) => {
    if (field.length === 0) {
      throw new RetikzDataError(`data lineage: ${label}.fields[${index}] must be a non-empty string`);
    }
  });

  return { maxRows: value.maxRows, fields: [...value.fields] };
};

/** 解析 source identity 开关；默认 summary + 固定上限 */
const resolveSourceIdentityOptions = (
  value: DataLineageOptions['sourceIdentity'],
): false | Required<DataSourceIdentityOptions> => {
  if (value === false) return false;
  if (value === true || value === undefined) {
    return { mode: DataSourceIdentityMode.Summary, maxIndices: DEFAULT_SOURCE_IDENTITY_LIMIT };
  }

  const mode = value.mode ?? DataSourceIdentityMode.Summary;
  const maxIndices = value.maxIndices ?? DEFAULT_SOURCE_IDENTITY_LIMIT;
  if (!Number.isInteger(maxIndices) || maxIndices < 1) {
    throw new RetikzDataError('data lineage: sourceIdentity.maxIndices must be a positive integer');
  }

  return { mode, maxIndices };
};

/** 归一化 lineage 开关默认值 */
const resolveDataLineageOptions = (options: DataLineageOptions = {}): CanonicalDataLineageOptions => ({
  sourceIdentity: resolveSourceIdentityOptions(options.sourceIdentity),
  transformSteps: options.transformSteps ?? true,
  fieldFlow: options.fieldFlow ?? false,
  reducerOperations: options.reducerOperations ?? false,
  selectorOperations: options.selectorOperations ?? false,
  rowSamples: resolveDataSampleOptions(options.rowSamples, 'rowSamples'),
  calculationDetails: resolveDataSampleOptions(options.calculationDetails, 'calculationDetails'),
  ...(options.sink !== undefined ? { sink: options.sink } : {}),
  retainEvents: options.sink === undefined || options.retainEvents === true,
});

/** 按字段白名单裁剪 row 样本 */
const sampleRows = (rows: Array<DataRecord>, options: DataValueSampleOptions): Array<DataRecord> =>
  rows.slice(0, options.maxRows).map(row => {
    const out: DataRecord = {};
    for (const field of options.fields) out[field] = resolveFieldPath(row, field);
    return out;
  });

/** 生成来源索引摘要 */
const sourceIdentityOf = (
  rows: Array<DataRecord>,
  options: false | Required<DataSourceIdentityOptions>,
): DataSourceIdentity | undefined => {
  if (options === false) return undefined;

  const indices = readSourceIndicesOf(rows);
  const full = options.mode === DataSourceIdentityMode.Full;
  const visible = full ? indices : indices.slice(0, options.maxIndices);

  return {
    mode: options.mode,
    count: indices.length,
    indices: visible,
    truncated: !full && visible.length < indices.length,
  };
};

/**
 * 创建数据血缘记录器，同时返回收集到的 `events` 数组引用
 * @param options 血缘开关、采样白名单与流式回调配置；省略时按默认开关记录
 * @returns 兼具写入方法与 `events` 结果列表的记录器对象
 * @throws {RetikzDataError} 采样行数或字段白名单配置不合法
 */
export const createDataLineageRecorder = (options: DataLineageOptions = {}): DataLineageRecorder & DataLineageRun => {
  const resolved = resolveDataLineageOptions(options);
  const events: Array<DataLineageEvent> = [];

  const record = (event: DataLineageEvent): void => {
    if (resolved.retainEvents) events.push(event);
    resolved.sink?.(event);
  };

  return {
    events,
    recordSource: rows => {
      record({
        kind: 'source',
        rowCount: rows.length,
        ...(resolved.sourceIdentity !== false
          ? { sourceIdentity: sourceIdentityOf(rows, resolved.sourceIdentity) }
          : {}),
      });
    },
    recordTransformStep: input => {
      const operationKind = input.operation.kind;
      if (resolved.rowSamples !== false) {
        record({
          kind: 'rowSample',
          operationIndex: input.operationIndex,
          operationKind,
          phase: 'input',
          rows: sampleRows(input.inputRows, resolved.rowSamples),
        });
      }

      if (resolved.transformSteps) {
        record({
          kind: 'transformStep',
          operationIndex: input.operationIndex,
          operationKind,
          inputRowCount: input.inputRows.length,
          outputRowCount: input.outputRows.length,
          inputFields: [...input.inputFields],
          outputFields: [...input.outputFields],
          ...(resolved.sourceIdentity !== false
            ? {
                inputSourceIdentity: sourceIdentityOf(input.inputRows, resolved.sourceIdentity),
                outputSourceIdentity: sourceIdentityOf(input.outputRows, resolved.sourceIdentity),
              }
            : {}),
        });
      }

      if (resolved.fieldFlow) {
        record({
          kind: 'fieldFlow',
          operationIndex: input.operationIndex,
          operationKind,
          inputFields: [...input.inputFields],
          outputFields: [...input.outputFields],
        });
      }

      if (resolved.rowSamples !== false) {
        record({
          kind: 'rowSample',
          operationIndex: input.operationIndex,
          operationKind,
          phase: 'output',
          rows: sampleRows(input.outputRows, resolved.rowSamples),
        });
      }
    },
    recordReducerOperation: input => {
      if (!resolved.reducerOperations) return;

      record({
        kind: 'reducerOperation',
        operationKind: input.operation.kind,
        operation: input.operation,
        inputFields: [...input.inputFields],
        outputFields: [...input.outputFields],
        rowCount: input.rows.length,
        ...(resolved.sourceIdentity !== false
          ? { sourceIdentity: sourceIdentityOf(input.rows, resolved.sourceIdentity) }
          : {}),
        ...(resolved.calculationDetails !== false
          ? { detailRows: sampleRows(input.rows, resolved.calculationDetails) }
          : {}),
      });
    },
    recordSelectorOperation: input => {
      if (!resolved.selectorOperations) return;

      record({
        kind: 'selectorOperation',
        operationKind: input.operation.kind,
        operation: input.operation,
        inputFields: [...input.inputFields],
        rowCount: input.rows.length,
        ...(resolved.sourceIdentity !== false
          ? {
              sourceIdentity: sourceIdentityOf(input.rows, resolved.sourceIdentity),
              selectedSourceIdentity: sourceIdentityOf(input.selectedRows, resolved.sourceIdentity),
            }
          : {}),
        ...(resolved.calculationDetails !== false
          ? { detailRows: sampleRows(input.rows, resolved.calculationDetails) }
          : {}),
      });
    },
  };
};

/** 接入阶段新事件，统一裁剪采样和来源摘要，再按请求消费 sink */
export const importDataLineageEvents = (
  events: ReadonlyArray<DataLineageEvent>,
  options: DataLineageOptions,
  operationIndex?: number,
): Array<DataLineageEvent> => {
  const resolved = resolveDataLineageOptions(options);
  const retained: Array<DataLineageEvent> = [];

  const identity = (value?: DataSourceIdentity): DataSourceIdentity | undefined => {
    if (value === undefined || resolved.sourceIdentity === false) return undefined;

    const full = resolved.sourceIdentity.mode === 'full';
    const indices = full ? [...value.indices] : value.indices.slice(0, resolved.sourceIdentity.maxIndices);

    return {
      mode: resolved.sourceIdentity.mode,
      count: value.count,
      indices,
      truncated: value.truncated || indices.length < value.count,
    };
  };

  for (const event of events) {
    if (
      (event.kind === 'transformStep' && !resolved.transformSteps) ||
      (event.kind === 'fieldFlow' && !resolved.fieldFlow) ||
      (event.kind === 'reducerOperation' && !resolved.reducerOperations) ||
      (event.kind === 'selectorOperation' && !resolved.selectorOperations) ||
      (event.kind === 'rowSample' && resolved.rowSamples === false)
    )
      continue;

    let safe: DataLineageEvent;

    switch (event.kind) {
      case 'source':
        safe = { ...event, sourceIdentity: identity(event.sourceIdentity) };
        break;
      case 'transformStep':
        safe = {
          ...event,
          operationIndex: operationIndex ?? event.operationIndex,
          inputSourceIdentity: identity(event.inputSourceIdentity),
          outputSourceIdentity: identity(event.outputSourceIdentity),
        };
        break;
      case 'fieldFlow':
        safe = { ...event, operationIndex: operationIndex ?? event.operationIndex };
        break;
      case 'rowSample': {
        if (resolved.rowSamples === false) continue;

        safe = {
          ...event,
          operationIndex: operationIndex ?? event.operationIndex,
          rows: sampleRows(event.rows, resolved.rowSamples),
        };
        break;
      }
      case 'reducerOperation':
        safe = {
          ...event,
          sourceIdentity: identity(event.sourceIdentity),
          detailRows:
            resolved.calculationDetails === false || event.detailRows === undefined
              ? undefined
              : sampleRows(event.detailRows, resolved.calculationDetails),
        };
        break;
      case 'selectorOperation':
        safe = {
          ...event,
          sourceIdentity: identity(event.sourceIdentity),
          selectedSourceIdentity: identity(event.selectedSourceIdentity),
          detailRows:
            resolved.calculationDetails === false || event.detailRows === undefined
              ? undefined
              : sampleRows(event.detailRows, resolved.calculationDetails),
        };
        break;
    }

    resolved.sink?.(safe);
    if (resolved.retainEvents) retained.push(safe);
  }

  return retained;
};
