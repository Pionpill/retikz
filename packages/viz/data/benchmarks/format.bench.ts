import { collectFormatFields, resolveFormatRegistry } from '@retikz/data';
import { expect } from 'vitest';

import { dataBench } from './_workloads';

for (const count of [4, 32]) {
  dataBench('format', 'collectFormatFields/一半字段参与绑定', 'fields=' + count, () => {
    const fields = Array.from({ length: count }, (_, i) => ({ name: 'f' + i, format: 'epochSeconds' }));
    const bound = new Set(fields.slice(0, count / 2).map(field => field.name));
    const registry = resolveFormatRegistry();
    const types = new Map<string, 'temporal'>();
    return {
      run: () => collectFormatFields(fields, types, bound, registry),
      verify: result => {
        expect([...result.parsers.keys()]).toEqual([...bound]);
        expect(result.fieldTypeMap.get('f0')).toBe('temporal');
        expect(result.parsers.get('f0')?.('2')).toBe(2000);
      },
    };
  });
}
