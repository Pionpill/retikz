import type { IRChild, IRContextualColor, CanonicalTheme } from '@retikz/core';
import type { ZodType } from 'zod';

import type { InputSurfaceConfig } from '../../../presentation';
import type { IRCodeBlock } from '../schemas';

/** 代码实体内部共享的有限视觉角色 */
export type CodeBlockTokens = Readonly<{
  /** 标题、成员名称与逻辑正文颜色 */
  textColor: IRContextualColor;
  /** 说明、类型与默认 trail 颜色 */
  mutedTextColor: IRContextualColor;
  /** 默认 icon 颜色 */
  accentColor: IRContextualColor;
  /** 签名与方法名称字体 */
  codeFontFamily: string;
  /** 内容分区背景；省略使用基础 Section 默认 */
  sectionBackground?: InputSurfaceConfig['background'];
}>;

/** 代码实体内容组合时已经生效的主题 */
export type CodeBlockComposeContext = Readonly<{
  /** 当前 Core Scope 的有效主题 */
  theme: CanonicalTheme;
  /** 当前 Block 的有限视觉 token */
  codeBlockTokens: CodeBlockTokens;
}>;

/**
 * 用独立 Source 描述一个封装代码实体，内容下沉为唯一 Standard Block
 * @template TSource schema 校验且传入 compose 的领域 Source
 */
export type CodeBlockDefinition<TSource extends IRCodeBlock> = Readonly<{
  /** 自定义实体的公开命名空间 */
  namespace: TSource['namespace'];
  /** 命名空间内的实体判别值 */
  type: TSource['type'];
  /** 组合完整公共 Block surface 的严格 Source schema */
  schema: ZodType<TSource>;
  /** 由有效 Core 主题自定义视觉角色；省略的字段继承默认值。 */
  resolveTokens?: (theme: CanonicalTheme) => Partial<CodeBlockTokens>;
  /** 生成 Header 与内容区，不生成根 Block 或第二份实体 identity */
  compose: (source: TSource, context: CodeBlockComposeContext) => ReadonlyArray<IRChild>;
}>;
