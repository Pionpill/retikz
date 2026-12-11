import type { AnyCompositeDefinition, IRScene, CompositeArtifact, CompositeArtifactOf } from '@retikz/core';
import type { CompileOptions, CompileResult } from '@retikz/reconciler';
import type { output as ZodOutput } from 'zod';

import type {
  AnyCellFormatterDefinition,
  AnyCellPresentationDefinition,
  AnyCellVisualScaleDefinition,
  AnyTableStructureDefinition,
  TableDataOptions,
  TableLayoutManifest,
  TableLayoutManifestSchema,
  TableThemeDefinition,
} from '../contract';
import type { TABLE_NAMESPACE } from '../schemas';

/** 表格编译与下沉阶段的运行时扩展选项 */
export type TablesLoweringOptions = TableDataOptions &
  Readonly<{
    /** 自定义表格结构定义列表 */
    structureDefinitions?: ReadonlyArray<AnyTableStructureDefinition>;
    /** 自定义单元格呈现器定义列表 */
    presentationDefinitions?: ReadonlyArray<AnyCellPresentationDefinition>;
    /** 自定义单元格格式化器定义列表 */
    formatterDefinitions?: ReadonlyArray<AnyCellFormatterDefinition>;
    /** 自定义单元格视觉比例尺定义列表 */
    visualScaleDefinitions?: ReadonlyArray<AnyCellVisualScaleDefinition>;
    /** 自定义表格主题定义列表 */
    tableThemeDefinitions?: ReadonlyArray<TableThemeDefinition>;
  }>;

/** 表格组合节点产出的带类型编译产物 */
export type TableCompileArtifact = CompositeArtifact<
  typeof TABLE_NAMESPACE,
  'table',
  ZodOutput<typeof TableLayoutManifestSchema>
>;

/**
 * 编译单个表格场景的分层选项
 *
 * @template TComposite 额外注册的组合定义类型联合，决定编译结果中可出现的扩展产物类型，默认为 `never`
 */
export type CompileTableOptions<TComposite extends AnyCompositeDefinition = never> = Readonly<{
  /** 可选的 Core 根主题配置 */
  theme?: IRScene['theme'];
  /** 表格结构、格式化、呈现、视觉编码、主题与数据扩展选项 */
  lower?: TablesLoweringOptions;
  /** 其余 Core 编译选项及额外组合定义 */
  compile?: CompileOptions<TComposite>;
}>;

/**
 * 单次表格编译产出的场景、完整产物列表与根表格布局清单
 *
 * @template TComposite 额外注册的组合定义类型联合，决定编译结果中可出现的扩展产物类型，默认为 `never`
 */
export type CompileTableResult<TComposite extends AnyCompositeDefinition = never> = Readonly<
  CompileResult<TableCompileArtifact | CompositeArtifactOf<TComposite>> & {
    /** 与根表格编译产物共享同一引用的只读布局清单 */
    manifest: TableLayoutManifest;
  }
>;
