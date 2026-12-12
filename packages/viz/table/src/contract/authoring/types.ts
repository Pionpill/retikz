import type { IRDataModel } from '@retikz/data';

import type {
  IRDetailTable,
  IRManualTable,
  IRManualTableStructure,
  IRTableCellPayload,
  IRTableDetailColumn,
} from '../../schemas';

/** 明细表格的列输入配置 */
export type InputTableDetailColumn = Omit<IRTableDetailColumn, 'header'> & {
  /** 列头内容；传入字符串时会自动转为标量值载荷 */
  header?: IRTableCellPayload | string;
};

/** 与宿主框架无关的明细表格输入配置 */
export type InputDetailTableConfig = Omit<IRDetailTable, 'namespace' | 'type' | 'data' | 'structure'> & {
  /** 运行时绑定的外部数据集引用名 */
  dataRef: string;
  /** 可选数据字段模型 */
  model?: IRDataModel;
  /** 按展示顺序声明的明细列列表 */
  columns: Array<InputTableDetailColumn>;
  /**
   * 是否生成列头行
   * @default true
   */
  header?: boolean;
};

/** 与宿主框架无关的手工表格输入配置 */
export type InputManualTableConfig = Omit<IRManualTable, 'namespace' | 'type' | 'data' | 'structure'> &
  Omit<IRManualTableStructure, 'kind'>;
