import type { AnyCellPresentationDefinition } from '../../contract';
import type { IRTableCellAppearance, IRTablePresentationRef } from '../../schemas';
import type { DeepReadonly } from '../../shared';

/** 呈现阶段消费的单个单元格呈现载体 */
export type InputTableCellPresentation =
  | Readonly<{
      /** 标量值单元格判别字段 */
      kind: 'value';
      /** 对应单元格的可选标识 */
      cellId?: string;
      /** 实际执行的呈现器引用 */
      presentation: IRTablePresentationRef;
      /** 级联解析完成的最终单元格外观 */
      appearance: DeepReadonly<IRTableCellAppearance>;
    }>
  | Readonly<{
      /** 直接内容单元格判别字段 */
      kind: 'content';
      /** 对应单元格的可选标识 */
      cellId?: string;
      /** 级联解析完成的最终单元格外观 */
      appearance: DeepReadonly<IRTableCellAppearance>;
    }>;

/** 表格呈现阶段的对齐载体与自定义呈现器选项 */
export type PresentTableOptions = Readonly<{
  /** 与格式化单元格等长且同序的呈现载体列表，显式标识须逐项一致 */
  cells?: ReadonlyArray<InputTableCellPresentation>;
  /** 自定义单元格呈现器定义列表 */
  presentationDefinitions?: ReadonlyArray<AnyCellPresentationDefinition>;
}>;
