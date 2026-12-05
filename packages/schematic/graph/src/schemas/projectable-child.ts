import type { IRChild } from '@retikz/core';
import { ChildSchema } from '@retikz/core';
import type { PropertyPath } from '@retikz/foundation';
import { isBlockPart, mapBlockChildren } from '@retikz/standard/block';
import { array, object } from 'zod';

import { GRAPH_NAMESPACE, GraphType } from '../shared';
import { EntitySchema } from './entity';
import { RelationSchema } from './relation';
import { GraphDefaultsSchema, GraphRuleSchema } from './theme';

const projectionFields = {
  role: true,
  kind: true,
  group: true,
  predicate: true,
  status: true,
  style: true,
} as const;
const entityFields = object(EntitySchema.pick(projectionFields).shape);
const relationFields = object(RelationSchema.pick({ ...projectionFields, direction: true }).shape);
const layerFields = object({
  defaultGraph: GraphDefaultsSchema.optional(),
  graphRules: array(GraphRuleSchema).optional(),
});

/** Core composite 的开放字段仍是 JSON；只接纳父 Graph 要读取的字段，不替第三方解释其载荷 */
export const GraphProjectableChildSchema = ChildSchema.superRefine((root, ctx) => {
  const inspect = (value: unknown, path: PropertyPath): void => {
    const reject = (field: PropertyPath, message: string) =>
      ctx.addIssue({ code: 'custom', path: [...path, ...field], message });
    if (value === null || typeof value !== 'object' || !('type' in value) || typeof value.type !== 'string') {
      reject([], 'Expected a drawable child.');
      return;
    }
    const record = value as Record<string, unknown>;
    const { namespace, type, children } = record;
    const drawable = record as IRChild;
    if (isBlockPart(drawable)) {
      // Validate only the slots Graph traverses. The Standard definition validates its own shell.
      if (children !== undefined && !Array.isArray(children)) {
        reject(['children'], 'Expected an array of drawable children.');
        return;
      }
      mapBlockChildren(drawable, (child, slot) => inspect(child, [...path, ...slot]));
      return;
    }
    if (namespace === GRAPH_NAMESPACE) {
      const fields =
        type === GraphType.Entity
          ? entityFields
          : type === GraphType.Relation
            ? relationFields
            : type === GraphType.Graph || type === GraphType.Group
              ? layerFields
              : undefined;
      if (fields) {
        const checked = fields.safeParse(record);
        if (!checked.success)
          for (const issue of checked.error.issues)
            ctx.addIssue({ code: 'custom', path: [...path, ...issue.path], message: issue.message });
      }
      if (type !== GraphType.Graph && type !== GraphType.Group) return;
    } else if (namespace !== undefined || type !== 'scope') return;
    if (children === undefined) return;
    if (!Array.isArray(children)) {
      reject(['children'], 'Expected an array of drawable children.');
      return;
    }
    children.forEach((child, index) => inspect(child, [...path, 'children', index]));
  };
  inspect(root, []);
});
