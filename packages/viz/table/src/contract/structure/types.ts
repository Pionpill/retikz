import type { FieldMeasurementType, IRDataModel, IRDataScalarValue } from '@retikz/data';
import type { ZodType } from 'zod';

import type { IRTableCellPayload, IRTableStructureOperation } from '../../schemas';
import type { DeepReadonly } from '../../shared';
import type { TableStructureOutput } from './output';

/** 表格结构定义在构建阶段可读取的只读数据上下文 */
export type TableStructureContext = Readonly<{
  /** 表格根绑定的外部数据元信息；手工结构或无数据自定义结构为 `undefined` */
  data?: Readonly<{
    /** 外部数据集引用名 */
    reference: string;
    /** 递归只读的数据字段模型 */
    model?: DeepReadonly<IRDataModel>;
    /** 当前数据集各记录的稳定来源下标 */
    sourceIndices: ReadonlyArray<number>;
  }>;
  /**
   * 解析当前结构所需字段的测量类型
   *
   * @param sourceFields 待解析的字段名或点分路径集合
   * @returns 字段路径到测量类型的只读映射
   */
  resolveFieldTypes: (sourceFields: ReadonlySet<string>) => ReadonlyMap<string, FieldMeasurementType>;
  /**
   * 按稳定来源下标与字段路径读取标量值
   *
   * @param sourceIndex 外部数据记录的稳定来源下标
   * @param field 字段名或点分路径
   * @returns 对应标量值；字段缺失时返回 `undefined`
   */
  resolveField: (sourceIndex: number, field: string) => IRDataScalarValue | undefined;
}>;

/**
 * 表格结构能力的扩展定义契约
 *
 * @template TStructure 经 `schema` 校验后传入 `build` 的精确结构操作类型，默认为 `IRTableStructureOperation`
 */
export type TableStructureDefinition<TStructure extends IRTableStructureOperation = IRTableStructureOperation> = {
  /** 校验结构操作的运行时 schema，其 `kind` 字段必须是非空字面量 */
  schema: ZodType<TStructure>;
  /**
   * 将结构操作转换为声明式的规范行列与单元格候选输出
   *
   * @param spec 经 `schema` 校验后的结构操作
   * @param context 只读数据访问上下文
   * @returns 供表格管线校验并规范化的行列与单元格结构
   */
  build: (spec: TStructure, context: TableStructureContext) => TableStructureOutput;
};

/** 擦除结构操作泛型后的表格结构定义，供注册表统一持有 */
export type AnyTableStructureDefinition = Omit<TableStructureDefinition, 'schema' | 'build'> & {
  /** 供异构注册表统一校验的结构 schema */
  schema: ZodType;
  /**
   * 运行时结构构建函数，由注册表在 `schema` 校验后调用
   *
   * @param spec 经 `schema` 校验后的结构操作
   * @param context 只读数据访问上下文
   * @returns 供表格管线校验并规范化的行列与单元格结构
   */
  build: (spec: never, context: TableStructureContext) => TableStructureOutput;
};

/** 结构构建契约中使用的递归只读单元格载荷 */
export type ReadonlyTableCellPayload = DeepReadonly<IRTableCellPayload>;
