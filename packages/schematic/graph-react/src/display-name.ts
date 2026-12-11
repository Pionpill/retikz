/** Graph React 组件及内部嵌入标记的 `displayName` 常量 */
export const GraphDisplayName = {
  /** `Entity` 组件展示名 */
  Entity: 'RetikzGraphEntity',
  /** `Graph` 组件展示名 */
  Graph: 'RetikzGraphGraph',
  /** 独立渲染 `Graph` 时使用的内部嵌入标记展示名 */
  GraphRuntimeEmbed: 'RetikzGraphGraphRuntimeEmbed',
  /** `Group` 组件展示名 */
  Group: 'RetikzGraphGroup',
  /** `Relation` 组件展示名 */
  Relation: 'RetikzGraphRelation',
} as const;
