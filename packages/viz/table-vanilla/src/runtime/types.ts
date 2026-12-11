import type { IRScene } from '@retikz/core';
import type { ExternalDatasets, DataInputBindings, DataTransformExecutor } from '@retikz/data';
import type { IRTable, TablesLoweringOptions, TableLayoutManifest } from '@retikz/table';
import type { ProcessOptions, RenderToStringOptions } from '@retikz/vanilla';

/** `renderTable` 同步渲染模式的共享选项 */
export type TableRenderCommonOptions = RenderToStringOptions &
  Pick<ProcessOptions, 'compile'> & {
    /** 根级 Core 主题配置 */
    theme?: IRScene['theme'];
    /** 供表格编译读取的外部行数据集 */
    datasets?: ExternalDatasets;
    /** 表格结构、格式化、呈现、视觉编码、主题与数据扩展选项 */
    lowerOptions?: TablesLoweringOptions;
  };

/** 仅返回 SVG 字符串时的 `renderTable` 选项 */
export type TableRenderOptions = TableRenderCommonOptions & {
  /**
   * 省略或设为 `false` 时仅返回 SVG 字符串
   * @default false
   */
  artifacts?: false;
};

/** 同时返回 SVG 与布局清单时的 `renderTable` 选项 */
export type TableRenderArtifactOptions = TableRenderCommonOptions & {
  /** 设为 `true` 以同时返回 SVG 字符串与同次编译的表格布局清单 */
  artifacts: true;
};

/** 启用产物返回模式时的渲染结果 */
export type TableRenderArtifactResult = Readonly<{
  /** 渲染生成的 SVG 字符串 */
  svg: string;
  /** 与 SVG 同次编译产出的只读表格布局清单 */
  manifest: TableLayoutManifest;
}>;

/** `renderTable` 的重载函数签名 */
export type TableRenderer = {
  /**
   * 编译表格并同时返回 SVG 字符串与只读布局清单
   *
   * @param spec 顶层表格组合 IR
   * @param options 启用 `artifacts: true` 的渲染选项
   * @returns 包含 SVG 字符串与布局清单的只读结果对象
   */
  (spec: IRTable, options: TableRenderArtifactOptions): TableRenderArtifactResult;
  /**
   * 编译表格并返回 SVG 字符串
   *
   * @param spec 顶层表格组合 IR
   * @param options 可选的渲染与表格扩展选项
   * @returns 渲染生成的 SVG 字符串
   */
  (spec: IRTable, options?: TableRenderOptions): string;
};

/**
 * 异步表格渲染的共享选项，`datasets` 与 `dataBindings` 互斥
 *
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源，默认为 `never`
 */
export type TableRenderAsyncCommonOptions<TSource = never> = Omit<TableRenderCommonOptions, 'datasets'> &
  (
    | { datasets?: ExternalDatasets; dataBindings?: never }
    | { datasets?: never; dataBindings: DataInputBindings<TSource> }
  ) &
  Readonly<{
    /** 可选数据变换执行器配置与外部执行入口 */
    dataTransformExecutor?: DataTransformExecutor<TSource>;
    /** 请求取消信号 */
    signal?: AbortSignal;
  }>;

/** `renderTableAsync` 的重载函数签名 */
export type AsyncTableRenderer = {
  /**
   * 异步完成数据准备并编译渲染，同时返回 SVG 字符串与表格布局清单
   *
   * @template TSource 数据绑定与执行器支持的原生数据源句柄类型，默认为 `never`
   * @param spec 顶层表格组合 IR
   * @param options 启用 `artifacts: true` 的异步渲染选项
   * @returns 解析为包含 SVG 字符串与布局清单的只读结果对象的 Promise
   */
  <TSource = never>(
    spec: IRTable,
    options: TableRenderAsyncCommonOptions<TSource> & { artifacts: true },
  ): Promise<TableRenderArtifactResult>;
  /**
   * 异步完成数据准备并编译渲染，返回 SVG 字符串
   *
   * @template TSource 数据绑定与执行器支持的原生数据源句柄类型，默认为 `never`
   * @param spec 顶层表格组合 IR
   * @param options 可选的异步渲染与数据准备选项
   * @returns 解析为 SVG 字符串的 Promise
   */
  <TSource = never>(
    spec: IRTable,
    options?: TableRenderAsyncCommonOptions<TSource> & { artifacts?: false },
  ): Promise<string>;
};
