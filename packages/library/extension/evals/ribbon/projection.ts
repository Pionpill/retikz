import type { JsonValue } from '@retikz/foundation';

import { isJsonObject } from '../../../../../scripts/evals';

// Stop order is not significant. Only collapse a linear ramp when the task asks
// for a linear taper, not when it explicitly requests authored control points.
export function projectRibbon(input: JsonValue, reference: JsonValue): JsonValue {
  if (!isJsonObject(input) || !isJsonObject(input.kindOptions)) return input;
  const width = input.kindOptions.width;
  if (!isJsonObject(width)) return input;
  let projected = { ...width };
  if (
    width.kind === 'stops' &&
    Array.isArray(width.stops) &&
    width.stops.every(stop => isJsonObject(stop) && typeof stop.offset === 'number' && typeof stop.value === 'number')
  ) {
    const stops = width.stops.filter(isJsonObject).sort((a, b) => Number(a.offset) - Number(b.offset));
    projected.stops = stops;
    const first = stops.at(0);
    const last = stops.at(-1);
    if (
      isJsonObject(reference) &&
      isJsonObject(reference.kindOptions) &&
      isJsonObject(reference.kindOptions.width) &&
      reference.kindOptions.width.kind === 'taper' &&
      (width.interpolation ?? 'linear') === 'linear' &&
      first?.offset === 0 &&
      last?.offset === 1 &&
      stops.every(
        stop =>
          Math.abs(
            Number(stop.value) -
              (Number(first.value) + (Number(last.value) - Number(first.value)) * Number(stop.offset)),
          ) <= 1e-6,
      )
    )
      projected = { kind: 'taper', start: first.value, end: last.value };
  }
  if (projected.interpolation === 'linear' && (projected.kind === 'taper' || projected.kind === 'stops'))
    delete projected.interpolation;
  return { ...input, kindOptions: { ...input.kindOptions, width: projected } };
}
