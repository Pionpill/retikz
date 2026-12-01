import type { IRChild, IRNode, IRScope } from '@retikz/core';
import { LegendSchema } from '@retikz/standard/presentation';

const sampleNodesOf = (child: IRChild): Array<IRNode> =>
  'namespace' in child
    ? []
    : child.type === 'node'
      ? [child]
      : child.type === 'scope'
        ? child.children.flatMap(sampleNodesOf)
        : [];

export const swatchNodesOf = (scope: IRScope): Array<IRNode> => {
  const { content } = LegendSchema.parse(scope.children[0]);
  return content.kind === 'ramp'
    ? sampleNodesOf(content.sample)
    : content.items.flatMap(item => sampleNodesOf(item.sample));
};

export const labelsOf = (scope: IRScope): Array<IRNode> => {
  const { content, title } = LegendSchema.parse(scope.children[0]);
  const entries = content.kind === 'ramp' ? content.ticks : content.items;
  return [...(title ? [title] : []), ...entries.flatMap(entry => (entry.label ? [entry.label] : []))].filter(
    (child): child is IRNode => child.type === 'node',
  );
};
