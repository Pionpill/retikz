import type { ThemeMode } from '@retikz/core';

import type {
  AnyCellVisualScaleDefinition,
  CellVisualScaleResolveContext,
  TableCellAppearanceTracePath,
  TableCellPlanSource,
  TableLegendDescriptor,
} from '../../contract';
import type {
  IRTableCellAppearance,
  IRTableCellRule,
  IRTableCellVisualEncoding,
  IRTableDefaults,
  IRTableFormatterRef,
  IRTablePresentationRef,
  TableVisualChannel,
} from '../../schemas';
import type { DeepReadonly } from '../../shared';

/** 表格默认样式级联中的单层来源记录 */
export type TableDefaultsLayer = DeepReadonly<{
  /** 来源层类别 */
  kind: 'neutral' | 'style' | 'source';
  /** 稳定的来源层路径标识 */
  path: string;
  /** 该层贡献的稀疏默认值片段 */
  defaults?: IRTableDefaults;
}>;

/** 单次表格编译中完整的默认样式解析结果 */
export type TableDefaultsResolution = DeepReadonly<{
  /** 可选的生效 Core 主题名称 */
  name?: string;
  /** 当前生效的 Core 明暗主题模式 */
  mode: ThemeMode;
  /** 按级联顺序合并后的最终默认值 */
  defaults: IRTableDefaults;
  /** 按实际级联顺序排列的来源层列表 */
  layers: ReadonlyArray<TableDefaultsLayer>;
}>;

/** 单元格外观各叶路径到最终胜出者来源的映射 */
export type TableCellAppearanceTrace = DeepReadonly<Partial<Record<TableCellAppearanceTracePath, TableCellPlanSource>>>;

/** 经默认样式、视觉编码与规则解析后生成的单个单元格计划 */
export type TableCellPlanResolution =
  | Readonly<{
      /** 标量值单元格判别字段 */
      kind: 'value';
      /** 对应规范单元格的可选标识 */
      cellId?: string;
      /** 最终采用的格式化器引用 */
      formatter: DeepReadonly<IRTableFormatterRef>;
      /** 最终采用的呈现器引用 */
      presentation: DeepReadonly<IRTablePresentationRef>;
      /** 传给呈现与布局阶段的最终外观 */
      appearance: DeepReadonly<IRTableCellAppearance>;
      /** 标量值单元格的规则、编码与外观胜出者溯源 */
      trace: Readonly<{
        /** 格式化器胜出者来源 */
        formatter: TableCellPlanSource;
        /** 呈现器胜出者来源 */
        presentation: TableCellPlanSource;
        /** 外观逐叶胜出者来源 */
        appearance: TableCellAppearanceTrace;
        /** 按声明顺序记录的命中规则下标 */
        matchedRuleIndices: ReadonlyArray<number>;
        /** 实际为该单元格产出颜色的视觉编码标识列表 */
        encodingIds?: ReadonlyArray<string>;
      }>;
    }>
  | Readonly<{
      /** 直接内容单元格判别字段 */
      kind: 'content';
      /** 对应规范单元格的可选标识 */
      cellId?: string;
      /** 传给呈现与布局阶段的最终外观 */
      appearance: DeepReadonly<IRTableCellAppearance>;
      /** 直接内容单元格的规则与外观胜出者溯源 */
      trace: Readonly<{
        /** 外观逐叶胜出者来源 */
        appearance: TableCellAppearanceTrace;
        /** 按声明顺序记录的命中规则下标 */
        matchedRuleIndices: ReadonlyArray<number>;
      }>;
    }>;

/** 单元格计划解析选项 */
export type TableCellPlansResolveOptions = Readonly<{
  /** 按声明顺序应用的根级单元格规则 */
  rules?: ReadonlyArray<IRTableCellRule>;
  /** 按声明顺序应用的单元格视觉编码 */
  encodings?: ReadonlyArray<IRTableCellVisualEncoding>;
  /** 自定义单元格视觉比例尺定义列表 */
  visualScaleDefinitions?: ReadonlyArray<AnyCellVisualScaleDefinition>;
  /** 同次表格主题解析产出的默认调色板上下文 */
  scaleContext: CellVisualScaleResolveContext;
  /** 同次编译解析出的完整表格默认样式 */
  defaultTable?: TableDefaultsResolution;
}>;

/** 供布局清单记录的单个视觉编码解析摘要 */
export type TableEncodingResolution = Readonly<{
  /** 视觉编码唯一标识 */
  id: string;
  /** 视觉编码写入的颜色通道 */
  channel: TableVisualChannel;
  /** 解析使用的视觉比例尺定义名称 */
  scaleName: string;
  /** 实际获得编码颜色的规范单元格下标列表 */
  cellIndices: ReadonlyArray<number>;
}>;

/** 单次单元格计划解析产出的单元格计划、图例描述与视觉编码摘要集合 */
export type TablePlanResolution = Readonly<{
  /** 与规范单元格等长且同序的单元格计划列表 */
  cells: ReadonlyArray<TableCellPlanResolution>;
  /** 与实绘比例尺同源的领域图例描述列表 */
  legendDescriptors: ReadonlyArray<TableLegendDescriptor>;
  /** 供布局清单记录的视觉编码摘要列表 */
  encodings: ReadonlyArray<TableEncodingResolution>;
}>;
