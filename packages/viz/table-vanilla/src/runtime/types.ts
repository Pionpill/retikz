import type { IRScene } from '@retikz/core';
import type { ExternalDatasets, DataInputBindings, DataTransformExecutor } from '@retikz/data';
import type { IRTable, TablesLoweringOptions, TableLayoutManifest } from '@retikz/table';
import type { ProcessOptions, RenderToStringOptions } from '@retikz/vanilla';

/** renderTable 共享选项 */
export type TableRenderCommonOptions = RenderToStringOptions &
  Pick<ProcessOptions, 'compile'> & {
    /** renderTable 根级 Core Theme，与 React Layout 的 theme 语义相同 */
    theme?: IRScene['theme'];
    /** Table lowering 消费的外部 datasets */
    datasets?: ExternalDatasets;
    /** Table definitions 与其它 lowering 选项 */
    lowerOptions?: TablesLoweringOptions;
  };

/** renderTable 普通 SVG string 模式 */
export type TableRenderOptions = TableRenderCommonOptions & {
  /** 省略或 false 时只返回 SVG string */
  artifacts?: false;
};

/** renderTable artifact 模式 */
export type TableRenderArtifactOptions = TableRenderCommonOptions & {
  /** 返回 SVG 与 Table manifest sidecar */
  artifacts: true;
};

/** renderTable artifact 模式结果 */
export type TableRenderArtifactResult = Readonly<{
  /** SSR SVG 字符串 */
  svg: string;
  /** 与 SVG 同源的 Table layout manifest */
  manifest: TableLayoutManifest;
}>;

/** renderTable overload 合同 */
export type TableRenderer = {
  (spec: IRTable, options: TableRenderArtifactOptions): TableRenderArtifactResult;
  (spec: IRTable, options?: TableRenderOptions): string;
};

/**
 * 异步Table运行时选项，数据句柄不进入IR
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源；默认 never 表示不接入原生源
 */
export type TableRenderAsyncCommonOptions<TSource = never> = Omit<TableRenderCommonOptions, 'datasets'> &
  (
    | { datasets?: ExternalDatasets; dataBindings?: never }
    | { datasets?: never; dataBindings: DataInputBindings<TSource> }
  ) &
  Readonly<{
    /** 本次请求的数据执行器 */
    dataTransformExecutor?: DataTransformExecutor<TSource>;
    /** 请求取消信号 */
    signal?: AbortSignal;
  }>;

/** 异步Table保留同步入口的string/artifact返回选择 */
export type AsyncTableRenderer = {
  /**
   * 异步完成数据准备并返回 SVG 与表格编译产物
   * @template TSource 数据绑定与执行器支持的原生源类型，默认 never 表示不接入原生源
   */
  <TSource = never>(
    spec: IRTable,
    options: TableRenderAsyncCommonOptions<TSource> & { artifacts: true },
  ): Promise<TableRenderArtifactResult>;
  /**
   * 异步完成数据准备并返回 SVG 字符串
   * @template TSource 数据绑定与执行器支持的原生源类型，默认 never 表示不接入原生源
   */
  <TSource = never>(
    spec: IRTable,
    options?: TableRenderAsyncCommonOptions<TSource> & { artifacts?: false },
  ): Promise<string>;
};
