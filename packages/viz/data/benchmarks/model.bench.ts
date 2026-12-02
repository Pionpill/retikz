import { createDataView, resolveDataRows } from '@retikz/data';
import type { FieldMeasurementTypeMap } from '@retikz/data';
import { expect } from 'vitest';

import { rowCounts, dataBench, makeRows, model } from './_workloads';

for (const count of rowCounts) {
  const shapes = [
    { width: 8, bound: 4, nested: false },
    { width: 32, bound: 4, nested: false },
    { width: 8, bound: 8, nested: false },
    { width: 8, bound: 4, nested: true },
  ];
  for (const { width, bound, nested } of shapes) {
    dataBench('model', 'resolveDataRows', `rows=${count},width=${width},bound=${bound},nested=${nested}`, () => {
      const names = Array.from({ length: width }, (_, i) => 'f' + i);
      const rows = Array.from({ length: count }, (_, i) =>
        Object.fromEntries(names.map(name => [name, nested ? { value: String(i) } : String(i)])),
      );
      const types: FieldMeasurementTypeMap = new Map(names.slice(0, bound).map(name => [name, 'continuous']));
      const paths = nested ? Object.fromEntries(names.map(name => [name, name + '.value'])) : undefined;
      return {
        run: () => resolveDataRows(rows, types, paths),
        verify: result => {
          expect(result).toHaveLength(count);
          expect(result[count - 1][names[bound - 1]]).toBe(count - 1);
          expect(result[0]).not.toBe(rows[0]);
          if (bound < width) expect(result[0][names[bound]]).toBe(rows[0][names[bound]]);
        },
      };
    });
  }
  for (const infer of [false, true]) {
    dataBench('model', infer ? 'createDataView/infer-x' : 'createDataView/declared', 'rows=' + count, () => {
      const rows = makeRows(count);
      const fields = model.map(field => (infer && field.name === 'x' ? { name: 'x' } : field));
      return {
        run: () => createDataView(rows, fields),
        verify: result => {
          expect(result.rows).toBe(rows);
          expect(result.model).toEqual(model);
        },
      };
    });
  }
}
