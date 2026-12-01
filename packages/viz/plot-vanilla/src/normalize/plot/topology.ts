import type { IRDataStackTransform, IRDataTransform, IRDataTransformDeclaration } from '@retikz/data';
import { BuiltinDataTransform } from '@retikz/data';

import type { PlotDeclarationNormalizationState, PlotAuthoringContext } from './contracts';
import { buildShortcutTransforms } from './scale-coordinate';

const isStackTransform = (transform: IRDataTransform): transform is IRDataStackTransform =>
  transform.kind === BuiltinDataTransform.Stack;

/** 归并根 transforms、声明 transforms 与 mark shortcut transforms */
export const assembledTransformsOf = (
  collected: PlotDeclarationNormalizationState,
  context: PlotAuthoringContext,
): Array<IRDataTransformDeclaration> => {
  const explicitTransforms = [...(context.dataTransforms ?? []), ...collected.transforms];
  const shortcutTransforms = [
    ...collected.shortcutTransforms,
    ...buildShortcutTransforms(collected.marks, context.markTransformShortcuts),
  ];
  const stackSignature = (transform: IRDataStackTransform): string =>
    JSON.stringify([
      transform.params.x ?? null,
      transform.params.y,
      transform.params.groupBy ?? null,
      transform.params.offset ?? 'zero',
      transform.params.startField ?? null,
      transform.params.endField ?? null,
    ]);
  const explicitStackSignatures = new Set(
    explicitTransforms
      .map(declaration => declaration.operation)
      .filter(isStackTransform)
      .map(stackSignature),
  );

  return [
    ...explicitTransforms,
    ...shortcutTransforms
      .filter(transform => !isStackTransform(transform) || !explicitStackSignatures.has(stackSignature(transform)))
      .map(operation => ({ operation })),
  ];
};
