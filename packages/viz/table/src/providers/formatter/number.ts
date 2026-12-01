import { formatLocale as d3FormatLocale } from 'd3-format';
import { strictObject, string } from 'zod';

import { defineCellFormatter } from '../../contract';
import { RetikzTableError } from '../../error';
import { BuiltinTableCellFormatter } from '../../schemas';

const TABLE_NUMBER_LOCALE = d3FormatLocale({
  decimal: '.',
  thousands: ',',
  grouping: [3],
  currency: ['$', ''],
  percent: '%',
  minus: '−',
  nan: 'NaN',
});

/** 使用固定 locale 的内置 number formatter */
export const NUMBER_CELL_FORMATTER = defineCellFormatter({
  name: BuiltinTableCellFormatter.Number,
  optionsSchema: strictObject({
    specifier: string().optional(),
    nullText: string().optional(),
  }),
  format: ({ value }, options) => {
    if (value === null) return options.nullText ?? null;
    if (typeof value !== 'number') throw new RetikzTableError('number formatter requires a number or null value');
    return TABLE_NUMBER_LOCALE.format(options.specifier ?? '~g')(value);
  },
});
