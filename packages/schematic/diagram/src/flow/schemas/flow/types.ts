import type { infer as ZodInfer, input as ZodInput } from 'zod';

import type { FlowEndpointSchema, FlowEndpointTargetSchema } from './schema';
import type {
  FlowDefaultsEntitySchema,
  FlowDefaultsGroupCaptionSchema,
  FlowDefaultsGroupCaptionTextSchema,
  FlowDefaultsGroupSchema,
  FlowDefaultsLayoutSchema,
  FlowDefaultsRelationSchema,
  FlowDefaultsSchema,
  FlowDiagramSchema,
  FlowEntityLayoutSchema,
  FlowEntitySchema,
  FlowEntityStyleSchema,
  FlowGroupSchema,
  FlowLayoutIntentSchema,
  FlowLayoutSchema,
  FlowRelationSchema,
  FlowRelationStyleSchema,
  FlowRoutingSchema,
} from './schema';

/** 与具体布局算法解耦的 Flow 关系路由配置 */
export type IRFlowRouting = ZodInfer<typeof FlowRoutingSchema>;

/** 单个 Flow 布局作用域的稀疏方向与间距覆盖 */
export type IRFlowLayoutIntent = ZodInfer<typeof FlowLayoutIntentSchema>;

/** 单个 Flow 实体的视觉样式覆盖 */
export type IRFlowEntityStyle = ZodInfer<typeof FlowEntityStyleSchema>;

/** 单个 Flow 实体的尺寸、外边距与文本排版覆盖 */
export type IRFlowEntityLayout = ZodInfer<typeof FlowEntityLayoutSchema>;

/** 单条 Flow 关系的路径样式覆盖 */
export type IRFlowRelationStyle = ZodInfer<typeof FlowRelationStyleSchema>;

/** Flow 默认配置中的布局间距片段 */
export type IRFlowDefaultsLayout = ZodInfer<typeof FlowDefaultsLayoutSchema>;

/** Flow 默认配置中的实体样式与布局片段 */
export type IRFlowDefaultsEntity = ZodInfer<typeof FlowDefaultsEntitySchema>;

/** Flow 默认配置中的分组标题区文本格式片段 */
export type IRFlowDefaultsGroupCaptionText = ZodInfer<typeof FlowDefaultsGroupCaptionTextSchema>;

/** Flow 默认配置中的分组标题区片段 */
export type IRFlowDefaultsGroupCaption = ZodInfer<typeof FlowDefaultsGroupCaptionSchema>;

/** Flow 默认配置中的分组外框与标题区片段 */
export type IRFlowDefaultsGroup = ZodInfer<typeof FlowDefaultsGroupSchema>;

/** Flow 默认配置中的关系样式与端点默认片段 */
export type IRFlowDefaultsRelation = ZodInfer<typeof FlowDefaultsRelationSchema>;

/** Flow 流程图的稀疏默认配置 */
export type IRFlowDefaults = ZodInfer<typeof FlowDefaultsSchema>;

/** 可 JSON 序列化的 Flow 实体输入 */
export type IRFlowEntity = ZodInfer<typeof FlowEntitySchema>;

/** 可 JSON 序列化的 Flow 可见分组输入，通过 `children` 引用直接子元素 `id` */
export type IRFlowGroup = ZodInfer<typeof FlowGroupSchema>;

/** 可 JSON 序列化的 Flow 不可见排列容器输入，通过 `children` 引用直接子元素 `id` */
export type IRFlowLayout = ZodInfer<typeof FlowLayoutSchema>;

/** 可 JSON 序列化的 Flow 根级关系输入 */
export type IRFlowRelation = ZodInfer<typeof FlowRelationSchema>;

/** 可 JSON 序列化的 Flow 流程图输入 */
export type IRFlowDiagram = Omit<ZodInfer<typeof FlowDiagramSchema>, 'groups' | 'layouts' | 'position'> &
  Partial<Pick<ZodInfer<typeof FlowDiagramSchema>, 'groups' | 'layouts'>> &
  Pick<ZodInput<typeof FlowDiagramSchema>, 'position'>;

/** 可 JSON 序列化的关系端点声明（字符串 `id` 或带约束对象） */
export type IRFlowEndpoint = ZodInfer<typeof FlowEndpointSchema>;

/** 已解析并可直接下沉给 Core 的关系端点目标 */
export type FlowEndpointTarget = ZodInfer<typeof FlowEndpointTargetSchema>;
