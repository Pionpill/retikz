import { createTableRuntimeContribution, TABLE_NAMESPACE } from '@retikz/table';
import type { InputEmbedAdapter, InputEmbedContext } from '@retikz/vanilla';

import type { InputTableEmbed } from '../normalize/table';
import { normalizeTable } from '../normalize/table';

/** 将已就绪的 Table 数据绑定到根实例 */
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
