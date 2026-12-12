import type { IRChild, IRContextualColor, CanonicalTheme } from '@retikz/core';
import type { ZodType } from 'zod';

import type { IRSurface } from '../../../presentation';
import type { IRCodeBlock } from '../schema';

/** 代码块实体内部共享的视觉配色与字体配置 */
export type CodeBlockTokens = Readonly<{
  /** 标题、成员名称与逻辑正文使用的文字颜色；未自定义时回退为 `'currentColor'` */
  textColor: IRContextualColor;
  /** 辅助说明、类型文本与默认尾部装饰使用的弱化颜色；未自定义时取当前主题的 `colors.semantic.guide` */
  mutedTextColor: IRContextualColor;
  /** 默认图标与强调装饰使用的颜色；未自定义时取当前主题的 `colors.categorical[0]` */
  accentColor: IRContextualColor;
  /** 签名与方法名称等代码片段使用的字体族；未自定义时回退为 `'monospace'` */
  codeFontFamily: string;
  /** 内容分区使用的背景样式；省略时沿用 `blockSection` 默认背景 */
  sectionBackground?: IRSurface['background'];
}>;

/** 代码块实体执行内容组合时接收的运行时上下文 */
export type CodeBlockComposeContext = Readonly<{
  /** 当前 Core 作用域下已经生效的规范化主题 */
  theme: CanonicalTheme;
  /** 结合当前主题与实体自定义覆盖解析出的视觉配置 */
  codeBlockTokens: CodeBlockTokens;
}>;

/**
 * 自定义代码块实体的完整定义，描述如何校验领域输入并将其内容展开到统一的 Standard Block 外壳中
 * @template TSource 经 `schema` 校验通过并传入 `compose` 的领域输入类型
 */
export type CodeBlockDefinition<TSource extends IRCodeBlock> = Readonly<{
  /** 自定义代码块实体的公开命名空间 */
  namespace: TSource['namespace'];
  /** 命名空间内用于区分该代码块的实体类型标识 */
  type: TSource['type'];
  /** 用于校验该实体完整输入的严格 Zod schema，应包含公共块外框字段与领域专有字段 */
  schema: ZodType<TSource>;
  /**
   * 基于当前生效的 Core 主题覆盖默认视觉配置；省略的字段自动继承框架默认值
   * @param theme 当前作用域生效的规范化主题
   * @returns 需要覆盖的部分视觉配置
   */
  resolveTokens?: (theme: CanonicalTheme) => Partial<CodeBlockTokens>;
  /**
   * 将校验通过的领域输入展开为根 Block 内部的子节点列表（如头部与内容分区），外层根 Block 容器由框架统一包裹
   * @param source 已通过 schema 校验的实体输入
   * @param context 包含当前有效主题与解析后视觉配置的组合上下文
   * @returns 挂载到根 Block `children` 下的子节点列表
   */
  compose: (source: TSource, context: CodeBlockComposeContext) => ReadonlyArray<IRChild>;
}>;
