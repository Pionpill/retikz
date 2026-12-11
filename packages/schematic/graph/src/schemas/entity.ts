import { NodeLayoutSchema, NodeSchema } from '@retikz/core';
import { createOpenStringSchema, NonBlankStringSchema } from '@retikz/foundation';
import { literal, strictObject, string } from 'zod';
import type { infer as ZodInfer } from 'zod';

import { BuiltinEntityRole, GRAPH_NAMESPACE, GraphType } from '../shared';
import { GraphPredicateRefSchema } from './predicate';
import { GraphStatusSchema } from './status';

/** 校验由图角色注册表解析的开放实体角色键 */
export const EntityRoleSchema = createOpenStringSchema(BuiltinEntityRole).describe(
  'Open Entity role key resolved by the configured Graph role registry.',
);

const EntityNodeSchema = strictObject(NodeSchema.shape).omit({
  aliasIds: true,
  type: true,
  shape: true,
  boundary: true,
  layout: true,
  cornerRadius: true,
}).shape;

/** 校验由角色拥有结构、复用 Core Node 非结构字段的图实体 */
export const EntitySchema = strictObject({
  namespace: literal(GRAPH_NAMESPACE).describe('Graph semantic element namespace.'),
  type: literal(GraphType.Entity).describe('Entity Source record discriminator.'),
  role: EntityRoleSchema,
  kind: NonBlankStringSchema.optional().describe(
    'Open stable subtype key whose registration identity is the selected Entity role and kind.',
  ),
  group: string()
    .optional()
    .describe('Optional semantic group key for Entities within a Graph; members share a categorical color by default.'),
  predicate: GraphPredicateRefSchema.optional().describe('Optional precise semantic predicate reference.'),
  status: GraphStatusSchema.optional().describe('Optional closed Graph semantic status.'),
  ...EntityNodeSchema,
  layout: NodeLayoutSchema.omit({ padding: true })
    .optional()
    .describe('Node layout overrides without role-owned padding.'),
  position: EntityNodeSchema.position.unwrap().optional().describe('Optional Core Node placement.'),
}).describe('JSON-safe Graph Entity with role-owned structure and the non-structural Core Node surface.');

export type IRGraphEntity = ZodInfer<typeof EntitySchema>;
