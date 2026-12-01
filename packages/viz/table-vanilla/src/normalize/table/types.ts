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

/** Table authoring 输入的精确变体 */
export const InputTableKind = {
  /** 逐条记录展开的明细表 */
  Detail: 'detail',
  /** 显式行优先单元格矩阵 */
  Manual: 'manual',
  /** 由自定义结构定义处理的表 */
  Custom: 'custom',
} as const;

/** Table authoring 输入变体的取值 */
export type InputTableKind = ValueOf<typeof InputTableKind>;

/** Detail Table 的无框架 authoring 输入 */
export type InputDetailTable = Readonly<{
  /** 标识明细表作者输入 */
  kind: typeof InputTableKind.Detail;
  /** 明细表结构与呈现的作者配置 */
  input: InputDetailTableConfig;
}>;

/** Manual Table 的无框架 authoring 输入 */
export type InputManualTable = Readonly<{
  /** 标识手动表格作者输入 */
  kind: typeof InputTableKind.Manual;
  /** 手动声明行列与单元格的作者配置 */
  input: InputManualTableConfig;
}>;

/** Custom Table 的无框架 authoring 输入 */
export type InputCustomTable = Readonly<{
  /** 标识自定义表格结构输入 */
  kind: typeof InputTableKind.Custom;
  /** 由自定义结构定义消费的表格配置，命名空间与组件类型由 adapter 补齐 */
  input: Omit<IRCustomTable, 'namespace' | 'type'>;
}>;

/** 尚待 Table Vanilla 归一化的 Table authoring 输入 */
export type InputTable = InputDetailTable | InputManualTable | InputCustomTable;

/** 已就绪的表格数据；无数据的 manual table 可以省略 */
export type InputTableData =
  | { datasets?: ExternalDatasets; preparedData?: never }
  | { datasets?: never; preparedData: PreparedTableData };

/** Table InputEmbed adapter 消费的完整无框架输入 */
export type InputTableEmbed = InputTableData &
  Readonly<{
    /** Table 作者输入或已构造的 Source；只有作者输入需要归一化 */
    table: InputTable | IRTable;
    /** Table definitions 与其他 lowering 选项 */
    lowerOptions?: TablesLoweringOptions;
    /** Cell 内嵌 Tier 2 内容所需的额外 composites */
    composites?: ReadonlyArray<AnyCompositeDefinition>;
  }>;
