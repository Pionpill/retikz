import type { AnyCompositeDefinition } from '@retikz/core';
import type { ExternalDatasets } from '@retikz/data';
import type { ValueOf } from '@retikz/foundation';
import type { PreparedTableData } from '@retikz/table';
import type {
  InputDetailTableConfig,
  IRCustomTable,
  IRTable,
  TablesLoweringOptions,
  InputManualTableConfig,
} from '@retikz/table';

/** 无框架表格作者输入变体枚举 */
export const InputTableKind = {
  /** 逐条记录展开的明细表 */
  Detail: 'detail',
  /** 显式行优先单元格矩阵 */
  Manual: 'manual',
  /** 由自定义结构定义处理的表格 */
  Custom: 'custom',
} as const;

/** 无框架表格作者输入变体类型 */
export type InputTableKind = ValueOf<typeof InputTableKind>;

/** 明细表格的无框架作者输入 */
export type InputDetailTable = Readonly<{
  /** 标识明细表格作者输入 */
  kind: typeof InputTableKind.Detail;
  /** 明细表格结构与呈现配置 */
  input: InputDetailTableConfig;
}>;

/** 手工表格的无框架作者输入 */
export type InputManualTable = Readonly<{
  /** 标识手工表格作者输入 */
  kind: typeof InputTableKind.Manual;
  /** 手工声明行列与单元格的配置 */
  input: InputManualTableConfig;
}>;

/** 自定义结构表格的无框架作者输入 */
export type InputCustomTable = Readonly<{
  /** 标识自定义结构表格作者输入 */
  kind: typeof InputTableKind.Custom;
  /** 由自定义结构定义消费的表格配置，命名空间与组合类型由适配器补齐 */
  input: Omit<IRCustomTable, 'namespace' | 'type'>;
}>;

/** 待归一化为表格 IR 的无框架作者输入联合类型 */
export type InputTable = InputDetailTable | InputManualTable | InputCustomTable;

/** 表格嵌入输入的数据供给选项，`datasets` 与 `preparedData` 互斥；无外部数据的手工表可省略 */
export type InputTableData =
  | { datasets?: ExternalDatasets; preparedData?: never }
  | { datasets?: never; preparedData: PreparedTableData };

/** 表格嵌入式适配器消费的完整无框架输入 */
export type InputTableEmbed = InputTableData &
  Readonly<{
    /** 表格作者输入或已构造的顶层表格 IR；作者输入会在下沉前自动归一化 */
    table: InputTable | IRTable;
    /** 表格结构、格式化、呈现、视觉编码、主题与数据扩展选项 */
    lowerOptions?: TablesLoweringOptions;
    /** 单元格内嵌 Tier 2 内容所需的额外组合定义 */
    composites?: ReadonlyArray<AnyCompositeDefinition>;
  }>;
