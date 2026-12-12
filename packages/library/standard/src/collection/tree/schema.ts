import { CompositeBaseSchema, FoldStepSchema, NodeSchema, PathSchema, ScopePropsSchema } from '@retikz/core';
import type { IRScopeProps } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { array, literal, never, strictObject, string, union, enum as zodEnum } from 'zod';
import type { ZodType, input as ZodInput } from 'zod';

/** 校验树节点的稀疏外观覆盖，允许覆盖节点形状（`shape`）、描边填充样式（`style`）与文字排布布局（`layout`） */
export const TreeNodeSchema = strictObject({
  shape: NodeSchema.shape.shape.describe('Node shape; defaults to circle after merging overrides.'),
  style: NodeSchema.shape.style,
  layout: NodeSchema.shape.layout,
});

/**
 * 校验并补齐树节点的默认配置，在合并全局 `defaultNode` 与局部 `node` 覆盖后应用
 * @description 默认形状为 `'circle'`，默认描边为 `'currentColor'`、线宽 `1`、填充 `'none'`，默认最小尺寸 `32`、内边距 `2`、外边距 `0`
 */
export const TreeNodeDefaultsSchema = TreeNodeSchema.extend({
  shape: NodeSchema.shape.shape.unwrap().default('circle'),
  style: NodeSchema.shape.style.unwrap().extend({
    stroke: NodeSchema.shape.style.unwrap().shape.stroke.default('currentColor'),
    strokeWidth: NodeSchema.shape.style.unwrap().shape.strokeWidth.default(1),
    fill: NodeSchema.shape.style.unwrap().shape.fill.default('none'),
  }),
  layout: NodeSchema.shape.layout.unwrap().extend({
    minimumSize: NodeSchema.shape.layout.unwrap().shape.minimumSize.unwrap().default(32),
    padding: NodeSchema.shape.layout.unwrap().shape.padding.unwrap().default(2),
    margin: NodeSchema.shape.layout.unwrap().shape.margin.unwrap().default(0),
  }),
});

/** 父子连线复用的核心路径外观配置，路径端点与折线几何由树布局生成 */
const TreePathSchema = PathSchema.omit({ type: true, id: true, children: true, kind: true, kindOptions: true });

/**
 * 校验树父子连线的稀疏覆盖配置，支持直线（`'straight'`）、两段直角折线（`'-|'`、`'|-'`）与三段折线（`'-|-'`、`'|-|'`）
 * @description 中间转折比例 `fraction` 仅在三段折线分支中接受
 */
export const TreeConnectionSchema = union([
  strictObject({
    route: zodEnum(['straight', '-|', '|-']).optional(),
    fraction: never().optional(),
    path: TreePathSchema.optional(),
  }),
  strictObject({
    route: FoldStepSchema.options[1].shape.via,
    fraction: FoldStepSchema.options[1].shape.fraction,
    path: TreePathSchema.optional(),
  }),
]);

/** 树连线路径的默认外观配置，在合并全局与节点级覆盖后补齐默认描边、填充与空标记列表 */
const TreePathDefaultsSchema = TreePathSchema.extend({
  style: PathSchema.shape.style.unwrap().extend({
    stroke: PathSchema.shape.style.unwrap().shape.stroke.default('currentColor'),
    strokeWidth: PathSchema.shape.style.unwrap().shape.strokeWidth.default(1),
    fill: PathSchema.shape.style.unwrap().shape.fill.default('none'),
  }),
  marks: PathSchema.shape.marks.unwrap().default([]),
});

/**
 * 校验并补齐树父子连线的完整默认配置，在合并全局 `defaultConnection` 与节点级 `connection` 后应用
 * @description 默认路由为 `'straight'`，路径默认描边为 `'currentColor'`、线宽 `1`、填充 `'none'`、标记为空数组
 */
export const TreeConnectionDefaultsSchema = union([
  TreeConnectionSchema.options[0].extend({
    route: TreeConnectionSchema.options[0].shape.route.unwrap().default('straight'),
    path: TreePathDefaultsSchema,
  }),
  TreeConnectionSchema.options[1].extend({ path: TreePathDefaultsSchema }),
]);

/** 校验树的整体布局配置，包含生长方向（`direction` 默认 `'down'`）、相邻层级间距（`levelGap` 默认 `32`）与兄弟子树包络间距（`siblingGap` 默认 `24`） */
export const TreeLayoutSchema = strictObject({
  direction: zodEnum(['down', 'up', 'right', 'left']).default('down').describe('Direction from root to descendants.'),
  levelGap: NonNegativeNumberSchema.default(32).describe('Clearance between adjacent levels.'),
  siblingGap: NonNegativeNumberSchema.default(24).describe('Clearance between sibling subtree envelopes.'),
});

/** 校验显式树节点对象除 `children` 外的字段，包含节点 `id`、文本内容 `content`、局部节点覆盖 `node` 及入边配置 `connection` */
export const TreeItemFieldsSchema = strictObject({
  id: NodeSchema.shape.id,
  content: string().optional().describe('Literal node text; omitted means an empty visible node.'),
  node: TreeNodeSchema.optional().describe('Sparse node shape, style, and layout overrides.'),
  connection: union([literal(false), TreeConnectionSchema])
    .optional()
    .describe('Parent-child connection overrides; false hides the connection.'),
});

/** 校验递归树节点声明，支持纯文本叶节点字符串，或带局部配置及有序子节点列表（允许 `null` 空占位槽）的节点对象 */
export const TreeItemSchema: ZodType<IRTreeItem, IRTreeItem> = union([
  string(),
  TreeItemFieldsSchema.extend({
    get children() {
      return array(TreeItemSchema.nullable()).optional();
    },
  }),
]);

/**
 * 校验树（Tree）组件的完整声明输入，以 `root` 描述静态有序树结构（传 `null` 表示空树，根节点不可配置入边 `connection`）
 * @description 支持全局 `defaultNode` 与 `defaultConnection` 覆盖，并校验整棵树中显式节点 `id` 互不重复
 */
export const TreeSchema = CompositeBaseSchema.extend({
  namespace: literal('standard').describe('Standard composite namespace.'),
  type: literal('tree').describe('Tree composite discriminator.'),
  ...ScopePropsSchema.shape,
  defaultNode: TreeNodeSchema.optional().describe('Sparse node shape, style, and layout overrides.'),
  defaultConnection: union([literal(false), TreeConnectionSchema])
    .optional()
    .describe('Parent-child connection overrides; false hides the connection.'),
  layout: TreeLayoutSchema.optional().describe('Growth direction and clearances between levels and subtree envelopes.'),
  label: NodeSchema.shape.label,
  root: union([
    string(),
    TreeItemFieldsSchema.extend({
      connection: never().optional().describe('Root node has no incoming connection.'),
      children: array(TreeItemSchema.nullable()).optional(),
    }),
  ])
    .nullable()
    .describe('Text leaf, configured recursive node, or null for an empty tree.'),
}).superRefine((source, context) => {
  const ids = new Set<string>();
  const visit = (item: IRTreeItem | null, path: Array<string | number>) => {
    if (item === null || typeof item === 'string') return;
    if (item.id !== undefined) {
      if (ids.has(item.id))
        context.addIssue({ code: 'custom', path: [...path, 'id'], message: 'Duplicate tree node id.' });
      ids.add(item.id);
    }
    item.children?.forEach((child, index) => visit(child, [...path, 'children', index]));
  };
  visit(source.root, ['root']);
});

/** 树节点声明输入，可为纯文本叶节点字符串，或包含局部样式、入边与有序子节点的递归对象 */
export type IRTreeItem =
  | string
  | (ZodInput<typeof TreeItemFieldsSchema> & {
      /** 有序子节点列表；传入 `null` 时保留对应位置的空子槽以维持兄弟对齐 */
      children?: Array<IRTreeItem | null>;
    });

/** 树节点的局部形状、样式与文字布局覆盖配置 */
export type IRTreeNode = ZodInput<typeof TreeNodeSchema>;

/** 树父子连线的路由方式、折点比例与路径外观覆盖配置 */
export type IRTreeConnection = ZodInput<typeof TreeConnectionSchema>;

/** 树的生长方向、相邻层级间距与兄弟子树间距配置 */
export type IRTreeLayout = ZodInput<typeof TreeLayoutSchema>;

/** 树（Tree）组件的声明式输入类型，以 `root` 描述整棵有序树并继承容器作用域属性 */
export type IRTree = Omit<ZodInput<typeof TreeSchema>, keyof IRScopeProps> & IRScopeProps;
