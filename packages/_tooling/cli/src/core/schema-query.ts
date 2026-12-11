import type { SceneSchema } from '@retikz/core';

type Schema = NonNullable<ReturnType<typeof SceneSchema.toJSONSchema>['$defs']>[string];

const asObject = (schema: boolean | Schema): Schema =>
  typeof schema === 'boolean' ? (schema ? {} : { not: {} }) : schema;

const unions = ['anyOf', 'oneOf', 'allOf'] as const;

/** Select an author property, following local references without charging a property level. */
export function selectSchema(root: Schema, path: string | undefined, depth: number): Schema | undefined {
  if (depth === 0 && path === undefined) return root;
  const { $defs: definitions = {}, ...body } = root;
  function target(ref: string): Schema {
    if (ref === '#') return body;
    const key = ref.slice('#/$defs/'.length);
    if (!ref.startsWith('#/$defs/') || !Object.hasOwn(definitions, key))
      throw new Error(`Unresolved schema reference: ${ref}`);
    return definitions[key];
  }

  function resolve(schema: Schema): Schema {
    const visited = new Set<string>();
    while (schema.$ref) {
      const { $ref, ...annotations } = schema;
      if (visited.has($ref)) throw new Error(`Circular schema alias: ${$ref}`);
      visited.add($ref);
      schema = { ...target($ref), ...annotations };
    }
    return schema;
  }

  function property(schema: Schema, key: string, seen: Set<Schema>): Array<Schema> {
    if (seen.has(schema)) return [];
    seen.add(schema);
    const node = resolve(schema);
    if (node.properties && Object.hasOwn(node.properties, key)) return [asObject(node.properties[key])];
    const branches = unions.flatMap(kind => node[kind] ?? []);
    if (Array.isArray(node.items)) branches.push(...node.items.map(asObject));
    else if (typeof node.items === 'object') branches.push(node.items);
    branches.push(...(node.prefixItems ?? []).map(asObject));
    return branches.flatMap(branch => property(branch, key, seen));
  }

  let selected: Schema = body;
  if (path !== undefined) {
    for (const key of path.split('.')) {
      if (!key) return undefined;
      const matches = property(selected, key, new Set());
      if (!matches.length) return undefined;
      selected = matches.length === 1 ? matches[0] : { anyOf: matches };
    }
  }

  if (depth === 0) {
    // Keep only reachable definitions. In a subtree, '#' still denotes the original component.
    const reachable: Record<string, Schema> = Object.create(null);
    function collect(value: unknown): unknown {
      if (Array.isArray(value)) return value.map(collect);
      if (!value || typeof value !== 'object') return value;
      return Object.fromEntries(
        Object.entries(value).map(([key, child]) => {
          if (key !== '$ref' || typeof child !== 'string') return [key, collect(child)];
          const name = child === '#' ? '__root' : child.slice('#/$defs/'.length);
          if (!Object.hasOwn(reachable, name)) {
            reachable[name] = {};
            reachable[name] = collect(target(child)) as Schema;
          }
          return [key, '#/$defs/' + name];
        }),
      );
    }
    const result = collect(resolve(selected)) as Schema;
    if (Object.keys(reachable).length) result.$defs = reachable;
    return result;
  }

  // Back edges refer to the corresponding ancestor in the view, not the original $defs.
  const ancestors = new Map<string, string>();
  function view(schema: Schema, levels: number, pointer: string): Schema {
    const ref = schema.$ref;
    const ancestor = ref && ancestors.get(ref);
    if (ancestor) return { $ref: ancestor };
    if (ref) ancestors.set(ref, pointer);
    const node = resolve(schema);
    const { properties, required, additionalProperties, propertyNames, items, prefixItems, ...result } = node;
    for (const kind of unions) {
      if (node[kind]) result[kind] = node[kind].map((part, i) => view(part, levels, pointer + '/' + kind + '/' + i));
    }
    if (levels > 0) {
      if (properties)
        result.properties = Object.fromEntries(
          Object.entries(properties).map(([key, field]) => [
            key,
            view(
              asObject(field),
              levels - 1,
              pointer + '/properties/' + key.replaceAll('~', '~0').replaceAll('/', '~1'),
            ),
          ]),
        );
      if (required) result.required = required;
      if (propertyNames !== undefined)
        result.propertyNames = view(asObject(propertyNames), levels - 1, pointer + '/propertyNames');
      if (additionalProperties !== undefined)
        result.additionalProperties =
          typeof additionalProperties === 'boolean'
            ? additionalProperties
            : view(additionalProperties, levels - 1, pointer + '/additionalProperties');
      if (items !== undefined)
        result.items = Array.isArray(items)
          ? items.map((part, i) => view(asObject(part), levels, pointer + '/items/' + i))
          : view(asObject(items), levels, pointer + '/items');
      if (prefixItems)
        result.prefixItems = prefixItems.map((part, i) => view(asObject(part), levels, pointer + '/prefixItems/' + i));
    }
    if (ref) ancestors.delete(ref);
    return result;
  }
  return view(selected, depth, '#');
}
