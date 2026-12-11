import { ScopePropsSchema } from '@retikz/core';
import { array, literal, strictObject } from 'zod';
import type { infer as ZodInfer, input as ZodInput } from 'zod';

import { GRAPH_NAMESPACE, GraphType } from '../shared';
import { GraphProjectableChildSchema } from './projectable-child';
import { GraphDefaultsSchema, GraphRuleSchema } from './theme';

/** 校验结合 Core Scope 完整能力与图局部上下文的图根组合节点 */
export const GraphSchema = strictObject({
  namespace: literal(GRAPH_NAMESPACE).describe('Graph semantic element namespace.'),
  type: literal(GraphType.Graph).describe('Graph Source assembly discriminator.'),
  ...ScopePropsSchema.shape,
  defaultGraph: GraphDefaultsSchema.optional().describe('Optional sparse Graph defaults for visible descendants.'),
  graphRules: array(GraphRuleSchema).optional().describe('Optional ordered Graph rules for visible descendants.'),
  children: array(GraphProjectableChildSchema)
    .optional()
    .describe('Optional ordered Core children in this Graph Scope.'),
}).describe('JSON-safe Graph Source composite combining the complete Core Scope surface with Graph-local context.');

/** 可 JSON 序列化的图根输入 */
export type IRGraph = Omit<ZodInfer<typeof GraphSchema>, 'position'> & Pick<ZodInput<typeof GraphSchema>, 'position'>;
