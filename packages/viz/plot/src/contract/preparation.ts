import type { DataInputBindings, DataLineageOptions, DataTransformExecutor, DataTransformResult } from '@retikz/data';

/** 单个 Plot 实例已完成的数据准备结果 */
export type PreparedPlotData = Readonly<{
  /** 根级数据变换结果 */
  root: DataTransformResult;
  /** 根作用域各图元的局部变换结果；独立实例对应 `undefined` */
  marks: ReadonlyArray<DataTransformResult | undefined>;
  /** 按实际分面面板与图元顺序排列的结果；独立实例对应 `undefined` */
  panels: ReadonlyArray<ReadonlyArray<DataTransformResult | undefined>>;
}>;

/**
 * Plot 数据异步准备的运行时配置
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type PlotDataPreparationOptions<TSource> = Readonly<{
  /** 按 `data.reference` 绑定的数据源输入 */
  dataBindings: DataInputBindings<TSource>;
  /** 本次准备使用的数据变换执行器 */
  dataTransformExecutor?: DataTransformExecutor<TSource>;
  /** 全部准备阶段共用的取消信号 */
  signal?: AbortSignal;
  /** 数据执行事件的溯源记录选项 */
  lineage?: DataLineageOptions;
}>;

/** 完成模型预检后提供的单次 Plot 数据准备句柄 */
export type PlotDataPreparation = Readonly<{
  /** 执行根变换以及全部图元与分面面板的数据计算 */
  execute: () => Promise<PreparedPlotData>;
}>;
