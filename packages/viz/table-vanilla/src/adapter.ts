import { createTableRuntimeContribution, TABLE_NAMESPACE } from '@retikz/table';
import type { InputEmbedAdapter, InputEmbedContext } from '@retikz/vanilla';

import { normalizeTable } from './normalize/table';
import type { InputTableEmbed } from './normalize/table';

/** 供 `@retikz/vanilla` 嵌入场景使用的 Table 适配器，负责归一化表格输入并接线运行时依赖与预处理数据 */
export const tableInputEmbedAdapter = {
  kind: TABLE_NAMESPACE,
  lower: (props: InputTableEmbed, _context: InputEmbedContext) => ({
    node: 'namespace' in props.table ? props.table : normalizeTable(props.table),
    providerDependencies: createTableRuntimeContribution({
      data: props.datasets,
      lowerOptions: props.lowerOptions,
      composites: props.composites,
    }),
    ...(props.preparedData === undefined ? {} : { runtimeInputs: [{ path: [], input: props.preparedData }] }),
  }),
} satisfies InputEmbedAdapter<InputTableEmbed>;
