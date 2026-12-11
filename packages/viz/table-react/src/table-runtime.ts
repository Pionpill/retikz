import type { AnyCompositeDefinition } from '@retikz/core';
import type { ExternalDatasets, DataRecord } from '@retikz/data';
import type { AssertEqual, ValueOf } from '@retikz/foundation';
import type { LayoutProps } from '@retikz/react';
import type { PreparedTableData } from '@retikz/table';
import type {
  IRTable,
  IRManualTable,
  TablesLoweringOptions,
  InputManualTableConfig,
  InputTableDetailColumn,
  TableLayoutManifest,
} from '@retikz/table';
import type { InputDetailTable, InputManualTable, InputTableEmbed } from '@retikz/table-vanilla';
import { InputTableKind } from '@retikz/table-vanilla';

import { buildDetailColumns } from './components/build-detail-columns';
import { buildManualStructure } from './components/build-manual-structure';
import type { DetailTableProps } from './DetailTable';
import { RetikzTableReactError } from './error';
import type { ManualTableProps } from './ManualTable';
import type { TableCommonProps, TableLayoutHostProps, TableProps } from './Table';

/** React 表格运行时的组件入口类型枚举 */
export const ReactTableRuntimeKind = {
  /** 通用 `IRTable` 入口 */
  Table: 'table',
  /** 明细表格组件入口 */
  Detail: 'detail',
  /** 手工表格组件入口 */
  Manual: 'manual',
} as const;

/** React 表格运行时的组件入口类型 */
export type ReactTableRuntimeKind = ValueOf<typeof ReactTableRuntimeKind>;

/** 独立表格模式允许透传给 `<Layout>` 的宿主属性键列表 */
const TABLE_LAYOUT_HOST_PROP_KEYS = [
  'handlers',
  'width',
  'height',
  'viewBox',
  'theme',
  'themeDefinitions',
  'className',
  'containerStyle',
  'renderer',
  'animate',
  'snapshotAt',
  'animationRef',
  'animations',

  'idPrefix',
  'nodeDistance',
  'fontSize',
  'shapes',
  'boundaries',
  'clips',
  'arrows',
  'patterns',
  'paths',
  'lowerTex',
] as const satisfies ReadonlyArray<keyof TableLayoutHostProps>;

type _TableLayoutHostPropKeysCheck = AssertEqual<
  (typeof TABLE_LAYOUT_HOST_PROP_KEYS)[number],
  keyof TableLayoutHostProps
>;

const _assertTableLayoutHostPropKeys: _TableLayoutHostPropKeysCheck = true;
void _assertTableLayoutHostPropKeys;

const EMPTY_COMPOSITES: ReadonlyArray<AnyCompositeDefinition> = Object.freeze([]);

const EMPTY_DATASETS: ExternalDatasets = Object.freeze({});

/** 三个表格 React 组件共享的标准化运行时输入 */
export type ReactTableRuntime = Readonly<{
  /** 表格作者输入或已构造的顶层表格 IR */
  table: InputTableEmbed['table'];
  /** 供表格编译消费的外部行数据集 */
  datasets: ExternalDatasets;
  /** 已完成异步准备的表格数据结果 */
  preparedData?: PreparedTableData;
  /** 保留原始引用的数据输入，用于独立渲染模式下的数据集缓存依赖 */
  datasetSource: ExternalDatasets | Array<DataRecord>;
  /** 明细表格原始行数组对应的外部数据集引用名 */
  datasetReference?: string;
  /** 表格结构、格式化、呈现、视觉编码、主题与数据扩展选项 */
  lowerOptions: TablesLoweringOptions;
  /** 单元格内嵌 Tier 2 内容所需的额外组合定义 */
  composites: ReadonlyArray<AnyCompositeDefinition>;
  /** 独立渲染模式下的布局清单回调 */
  onManifest?: (manifest: TableLayoutManifest) => void;
  /** 透传给 `<Layout>` 的宿主展示与编译属性 */
  display: Omit<TableLayoutHostProps, 'containerStyle'> & Pick<LayoutProps, 'style'>;
}>;

type AnyTableProps = TableProps | DetailTableProps | ManualTableProps;

/** 从共享属性对象提取表格编译与扩展选项 */
const lowerOptionsOf = (props: TableCommonProps): TablesLoweringOptions => ({
  structureDefinitions: props.structureDefinitions,
  formatterDefinitions: props.formatterDefinitions,
  presentationDefinitions: props.presentationDefinitions,
  visualScaleDefinitions: props.visualScaleDefinitions,
  tableThemeDefinitions: props.tableThemeDefinitions,
  formatDefinitions: props.formatDefinitions,
  fieldOrderDefinitions: props.fieldOrderDefinitions,
  transformDefinitions: props.transformDefinitions,
  statisticsReducerDefinitions: props.statisticsReducerDefinitions,
  rowSelectorDefinitions: props.rowSelectorDefinitions,
  regressionDefinitions: props.regressionDefinitions,
  transformImplementations: props.transformImplementations,
  statisticsReducerImplementations: props.statisticsReducerImplementations,
  rowSelectorImplementations: props.rowSelectorImplementations,
  regressionImplementations: props.regressionImplementations,
});

/** 统一提取 `<DetailTable>` 的 `columns` 属性或 `<DetailColumn>` 子节点 */
const detailColumnsOf = (props: DetailTableProps): Array<InputTableDetailColumn> => {
  if (props.columns !== undefined) return props.columns;
  return buildDetailColumns(props.children);
};

/** 统一提取 `<ManualTable>` 的 `rows` 属性或 `<Row>` / `<Cell>` 子节点 */
const manualStructureOf = (props: ManualTableProps): Pick<InputManualTableConfig, 'rows' | 'rowKinds'> => {
  if (props.rows === undefined) return buildManualStructure(props.children);

  return {
    rows: props.rows,
    ...(props.rowKinds === undefined ? {} : { rowKinds: props.rowKinds }),
  };
};

/** 从 `<DetailTable>` 属性构造无框架明细表格输入 */
const detailTableOf = (props: DetailTableProps): InputDetailTable => {
  const columns = detailColumnsOf(props);
  return {
    kind: InputTableKind.Detail,
    input: {
      ...(props.id === undefined ? {} : { id: props.id }),
      dataRef: props.dataRef,
      ...(props.model === undefined ? {} : { model: props.model }),
      ...(props.transform === undefined ? {} : { transform: props.transform }),
      ...(props.dataExecution === undefined ? {} : { dataExecution: props.dataExecution }),
      columns,
      ...(props.header === undefined ? {} : { header: props.header }),
      ...(props.layout === undefined ? {} : { layout: props.layout }),
      ...(props.meta === undefined ? {} : { meta: props.meta }),
      ...(props.rules === undefined ? {} : { rules: props.rules }),
      ...(props.encodings === undefined ? {} : { encodings: props.encodings }),
      ...(props.defaultCellLayout === undefined ? {} : { defaultCellLayout: props.defaultCellLayout }),
      ...(props.defaultAppearance === undefined ? {} : { defaultAppearance: props.defaultAppearance }),
      ...(props.defaultVisual === undefined ? {} : { defaultVisual: props.defaultVisual }),
      ...(props.defaultTable === undefined ? {} : { defaultTable: props.defaultTable }),
    },
  };
};

/** 从 `<ManualTable>` 属性构造无框架手工表格输入 */
const manualTableOf = (props: ManualTableProps): InputManualTable => {
  const structure = manualStructureOf(props);
  return {
    kind: InputTableKind.Manual,
    input: {
      ...(props.id === undefined ? {} : { id: props.id }),
      ...structure,
      ...(props.layout === undefined ? {} : { layout: props.layout }),
      ...(props.meta === undefined ? {} : { meta: props.meta }),
      ...(props.rules === undefined ? {} : { rules: props.rules }),
      ...(props.encodings === undefined ? {} : { encodings: props.encodings }),
      ...(props.defaultCellLayout === undefined ? {} : { defaultCellLayout: props.defaultCellLayout }),
      ...(props.defaultAppearance === undefined ? {} : { defaultAppearance: props.defaultAppearance }),
      ...(props.defaultVisual === undefined ? {} : { defaultVisual: props.defaultVisual }),
      ...(props.defaultTable === undefined ? {} : { defaultTable: props.defaultTable }),
    },
  };
};

/**
 * 将三种表格 React 组件属性解析为统一的独立或嵌入运行时输入
 *
 * @param kind 表格 React 组件入口类型
 * @param props 对应表格组件的 React 属性
 * @param options 嵌入模式标记；`embedded: true` 时拒绝仅支持独立渲染的宿主属性
 * @returns 标准化后的表格运行时输入对象
 * @throws {RetikzTableReactError} 当属性重复声明、手工表声明了 `dataExecution` 或嵌入模式传入独立宿主属性时抛出
 */
export const resolveReactTableRuntime = (
  kind: ReactTableRuntimeKind,
  props: AnyTableProps,
  options: Readonly<{ embedded?: boolean }> = {},
): ReactTableRuntime => {
  // 从共享属性中提取透传给 Layout 的宿主展示与编译选项
  const hostPropsOf = (hostProps: TableCommonProps): ReactTableRuntime['display'] =>
    Object.fromEntries(
      TABLE_LAYOUT_HOST_PROP_KEYS.flatMap(key => {
        const value = hostProps[key];
        if (value === undefined) return [];
        return [[key === 'containerStyle' ? 'style' : key, value]];
      }),
    );

  // 收集嵌入模式下不允许出现的独立渲染专属属性名
  const unsupportedEmbeddedPropsOf = (embeddedProps: TableCommonProps): Array<string> => {
    const unsupported: Array<string> = TABLE_LAYOUT_HOST_PROP_KEYS.filter(key => Object.hasOwn(embeddedProps, key));
    if (Object.hasOwn(embeddedProps, 'onManifest')) unsupported.push('onManifest');
    const plainProps = embeddedProps as TableCommonProps & { embeddables?: unknown };
    if (Object.hasOwn(plainProps, 'embeddables')) unsupported.push('embeddables');

    return unsupported;
  };

  let table: InputTableEmbed['table'];
  let datasets: ExternalDatasets;
  let datasetSource: ExternalDatasets | Array<DataRecord>;
  let datasetReference: string | undefined;
  let preparedData: PreparedTableData | undefined;
  if (kind === ReactTableRuntimeKind.Table) {
    const tableProps = props as TableProps;
    if (tableProps.dataExecution !== undefined && tableProps.spec.dataExecution !== undefined)
      throw new RetikzTableReactError('Table dataExecution cannot be supplied in both spec and root props');

    table = tableProps.spec;
    if (tableProps.dataExecution !== undefined) {
      const isManual = (source: IRTable): source is IRManualTable => source.structure.kind === InputTableKind.Manual;
      if (isManual(table)) throw new RetikzTableReactError('Manual Table does not accept dataExecution');
      table = { ...table, dataExecution: tableProps.dataExecution };
    }

    datasets = tableProps.datasets ?? EMPTY_DATASETS;
    datasetSource = datasets;
    preparedData = tableProps.preparedData;
  } else if (kind === ReactTableRuntimeKind.Detail) {
    const detailProps = props as DetailTableProps;
    const detailTable = detailTableOf(detailProps);
    table = detailTable;
    datasets = detailProps.rows === undefined ? EMPTY_DATASETS : { [detailTable.input.dataRef]: detailProps.rows };
    datasetSource = detailProps.rows ?? EMPTY_DATASETS;
    datasetReference = detailTable.input.dataRef;
    preparedData = detailProps.preparedData;
  } else {
    const manualProps = props as ManualTableProps;
    table = manualTableOf(manualProps);
    datasets = EMPTY_DATASETS;
    datasetSource = EMPTY_DATASETS;
  }

  if (options.embedded) {
    const unsupportedProps = unsupportedEmbeddedPropsOf(props);
    if (unsupportedProps.length > 0) {
      throw new RetikzTableReactError(
        `table react: embedded Table does not support standalone props: ${unsupportedProps.join(', ')}; move them to the outer <Layout>`,
      );
    }
  }

  return {
    table,
    datasets,
    preparedData,
    datasetSource,
    ...(datasetReference === undefined ? {} : { datasetReference }),
    lowerOptions: lowerOptionsOf(props),
    composites: props.composites ?? EMPTY_COMPOSITES,
    onManifest: props.onManifest,
    display: hostPropsOf(props),
  };
};

/**
 * 将表格 React 组件属性转换为可供 Vanilla 适配器消费的嵌入式表格输入
 *
 * @param kind 表格 React 组件入口类型
 * @param props 对应表格组件的 React 属性
 * @returns 供 `tableInputEmbedAdapter` 消费的嵌入输入对象
 * @throws {RetikzTableReactError} 当传入嵌入模式不支持的独立宿主属性或数据配置冲突时抛出
 */
export const createReactTableInput = (kind: ReactTableRuntimeKind, props: AnyTableProps): InputTableEmbed => {
  const runtime = resolveReactTableRuntime(kind, props, { embedded: true });
  return {
    table: runtime.table,
    ...(runtime.preparedData === undefined ? { datasets: runtime.datasets } : { preparedData: runtime.preparedData }),
    lowerOptions: runtime.lowerOptions,
    composites: runtime.composites,
  };
};
