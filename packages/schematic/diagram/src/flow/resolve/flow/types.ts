import type { CanonicalTheme } from '@retikz/core';
import type { GraphDefinitionOptions, IRGraphEntity, IRGraphRelation, IRGroup } from '@retikz/graph';

import type { FlowLayoutEndpoint, FlowThemeDefinition } from '../../contract';
import type {
  IRFlowDefaults,
  IRFlowDiagram,
  IRFlowEntity,
  IRFlowEntityLayout,
  IRFlowEntityStyle,
  IRFlowGroup,
  IRFlowLayout,
  IRFlowLayoutIntent,
  IRFlowRelation,
  IRFlowRouting,
} from '../../schemas';

/** 指向 Flow 输入中某个字段的属性路径，用于诊断与报错定位 */
export type FlowSourcePath = ReadonlyArray<string | number>;

/** 解析 Flow 流程图所需的主题与扩展注册上下文 */
export type FlowResolveContext = Readonly<{
  /** 当前生效的完整 Core Theme */
  theme: CanonicalTheme;
  /** 按名称索引的 Flow 主题定义注册表 */
  flowThemeDefinitions: ReadonlyMap<string, FlowThemeDefinition>;
  /** 供 Graph 语义投影使用的扩展定义配置 */
  graph?: GraphDefinitionOptions;
}>;

/** 解析完成后的规范 Flow 实体 */
export type CanonicalFlowEntity = Readonly<{
  /** 实体判别标识 */
  type: 'entity';
  /** 全局唯一的实体标识 */
  id: string;
  /** 原始实体 IR 输入 */
  source: IRFlowEntity;
  /** 投影生成的 Graph 实体 IR，供测量与最终物化使用 */
  graph: IRGraphEntity;
  /** 在最近布局作用域内的可选层级约束 */
  rank?: number;
  /** 合并默认配置与实例覆盖后的有效视觉样式 */
  style: IRFlowEntityStyle;
  /** 合并默认配置与实例覆盖后的有效尺寸与文本排版参数 */
  layout: IRFlowEntityLayout;
  /** 该实体在原始输入中的属性路径 */
  path: FlowSourcePath;
}>;

/** 解析完成后的规范 Flow 可见分组 */
export type CanonicalFlowGroup = Readonly<{
  /** 可见分组判别标识 */
  type: 'group';
  /** 全局唯一的分组标识，可作为关系端点引用 */
  id: string;
  /** 原始分组 IR 输入 */
  source: IRFlowGroup;
  /** 投影生成的 Graph 分组 IR，供外框测量与最终物化使用 */
  graph: IRGroup;
  /** 在父布局作用域内的可选层级约束 */
  rank?: number;
  /** 分组内部作用域的稀疏布局意图 */
  layout: IRFlowLayoutIntent;
  /** 分组作用域内关系可继承的默认路由覆盖 */
  routing?: IRFlowRouting;
  /** 按直接包含顺序排列的已解析子元素树 */
  elements: ReadonlyArray<CanonicalFlowElement>;
  /** 该分组在原始输入中的属性路径 */
  path: FlowSourcePath;
}>;

/** 解析完成后的规范 Flow 不可见排列容器 */
export type CanonicalFlowLayout = Readonly<{
  /** 不可见排列容器判别标识 */
  type: 'layout';
  /** 全局唯一的容器标识 */
  id: string;
  /** 原始布局容器 IR 输入 */
  source: IRFlowLayout;
  /** 在父布局作用域内的可选层级约束 */
  rank?: number;
  /** 容器内部作用域的有效布局意图 */
  layout: IRFlowLayoutIntent;
  /** 按直接包含顺序排列的已解析子元素树 */
  elements: ReadonlyArray<CanonicalFlowElement>;
  /** 该容器在原始输入中的属性路径 */
  path: FlowSourcePath;
}>;

/** 解析完成后的 Flow 元素联合（实体、可见分组或不可见排列容器） */
export type CanonicalFlowElement = CanonicalFlowEntity | CanonicalFlowGroup | CanonicalFlowLayout;

/** 解析完成后的规范 Flow 关系 */
export type CanonicalFlowRelation = Readonly<{
  /** 端点已归一化为 `FlowLayoutEndpoint` 的关系输入 */
  source: Omit<IRFlowRelation, 'source' | 'target'> & {
    /** 已补全默认落点策略的关系起点约束 */
    source: FlowLayoutEndpoint;
    /** 已补全默认落点策略的关系终点约束 */
    target: FlowLayoutEndpoint;
  };
  /** 投影生成的 Graph 关系 IR，包含已解析的有效方向与样式 */
  graph: IRGraphRelation;
  /** 关系局部的显式路由覆盖 */
  routing?: IRFlowRouting;
  /** 该关系在原始输入中的属性路径 */
  path: FlowSourcePath;
}>;

/** 解析完成后的规范 Flow 流程图模型 */
export type CanonicalFlowDiagram = Readonly<{
  /** 原始 Flow 流程图 IR 输入 */
  source: IRFlowDiagram;
  /** 合并主题与内联 `defaultFlow` 后的有效默认配置 */
  defaults: IRFlowDefaults;
  /** 根作用域的有效布局意图 */
  layout: IRFlowLayoutIntent;
  /** 根作用域的关系默认路由覆盖 */
  routing?: IRFlowRouting;
  /** 按根级包含顺序排列的已解析元素树 */
  elements: ReadonlyArray<CanonicalFlowElement>;
  /** 保持原始声明顺序的已解析根级关系列表 */
  relations: ReadonlyArray<CanonicalFlowRelation>;
}>;
