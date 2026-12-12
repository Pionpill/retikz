import { CssColorSchema } from '@retikz/core';
import { resolveScale } from '@retikz/data';
import { number, strictObject, tuple } from 'zod';

import { defineCellVisualScale } from '../../contract';
import { RetikzTableError } from '../../error';
import { BuiltinTableCellVisualScale } from '../../schemas';

const domainSchema = tuple([number(), number()]).refine(([start, end]) => start <= end, {
  message: 'sequential-color domain start must be less than or equal to end',
});

const rangeSchema = tuple([CssColorSchema, CssColorSchema]);

/** 将连续数值线性插值为颜色的内置视觉比例尺 */
export const SEQUENTIAL_COLOR_CELL_VISUAL_SCALE = defineCellVisualScale({
  name: BuiltinTableCellVisualScale.SequentialColor,
  optionsSchema: strictObject({
    domain: domainSchema.optional(),
    range: rangeSchema.optional(),
  }),
  resolve: (options, values, context) => {
    const numbers = values.map(value => {
      if (typeof value !== 'number') throw new RetikzTableError('sequential-color selected values must be numbers');
      return value;
    });
    if (options.domain === undefined && numbers.length === 0) return undefined;

    const domain: [number, number] =
      options.domain === undefined
        ? [Math.min(...numbers), Math.max(...numbers)]
        : [options.domain[0], options.domain[1]];
    const selectedRange = options.range ?? context.sequentialColors;
    if (selectedRange === undefined) {
      throw new RetikzTableError('sequential-color requires a range or sequential Table defaults');
    }

    const range: [string, string] = [selectedRange[0], selectedRange[1]];
    const mapping = resolveScale(
      { type: 'linear', domain, range, params: { interpolation: 'color', clamp: true } },
      { values },
    );

    return {
      of: value => {
        if (typeof value !== 'number') throw new RetikzTableError('sequential-color values must be numbers');
        const mapped = mapping.map(value);
        return typeof mapped === 'string' ? mapped : undefined;
      },
      legendForm: 'ramp',
      domain,
      range,
    };
  },
});
