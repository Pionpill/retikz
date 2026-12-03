import { resolveDataTransforms } from '@retikz/data';
import type { IRDataTransformDeclaration } from '@retikz/data';
import { expect } from 'vitest';

import { dataBench, model, prepareOptions } from '../_workloads';

for (const count of [1, 8]) {
  dataBench('transform', 'resolveDataTransforms/连续派生字段', 'stages=' + count, () => {
    const { registry, context } = prepareOptions();
    const options = { ...context, transformRegistry: registry };
    const declarations: Array<IRDataTransformDeclaration> = Array.from({ length: count }, (_, index) => ({
      operation: {
        kind: 'derive-interval',
        params: {
          from: index === 0 ? 'x' : 'end' + (index - 1),
          startField: 'start' + index,
          endField: 'end' + index,
        },
      },
    }));
    return {
      run: () => resolveDataTransforms(declarations, model, options),
      verify: result => {
        expect(result.stages).toHaveLength(count);
        const expectedNames = [
          ...model.map(field => field.name),
          ...declarations.flatMap((_, i) => ['start' + i, 'end' + i]),
        ];
        expect(result.stages[count - 1].outputModel.map(field => field.name)).toEqual(expectedNames);
      },
    };
  });
}
