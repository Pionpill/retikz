import type { CompositeDefinition } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import type { ExternalDatasets } from '@retikz/data';
import type { output as ZodOutput } from 'zod';

import { TableLayoutManifestSchema } from '../contract';
import type { IRTable } from '../schemas';
import { TABLE_NAMESPACE, TableComposite, TableSchema } from '../schemas';
import { resolveTableTransaction } from './layout';
import type { TablesLoweringOptions } from './types';

/**
 * 创建具备布局感知能力的表格组合定义列表，供注入 Core 编译选项使用
 *
 * @param datasets 按数据集引用名索引的外部行数据集
 * @param options 可选的表格结构、格式化器、呈现器、视觉比例尺、主题与数据扩展选项
 * @returns 包含顶层 `table.table` 组合定义的数组
 */
export const createTableCompositeDefinitions = (
  datasets: ExternalDatasets,
  options: TablesLoweringOptions = {},
): Array<
  CompositeDefinition<
    IRTable,
    typeof TABLE_NAMESPACE,
    typeof TableComposite.Table,
    ZodOutput<typeof TableLayoutManifestSchema>
  >
> => [
  defineComposite({
    namespace: TABLE_NAMESPACE,
    type: TableComposite.Table,
    schema: TableSchema,
    artifactSchema: TableLayoutManifestSchema,
    compile: (spec: IRTable, context) => {
      const transaction = resolveTableTransaction(spec, datasets, options, context);
      return {
        children: transaction.children,
        artifact: transaction.manifest,
      };
    },
  }),
];
