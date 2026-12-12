import type { IRCodeBlock } from '../schema';
import type { CodeBlockDefinition } from './types';

/**
 * 声明并冻结自定义代码块实体定义，供后续通过 `createCodeBlockContribution` 注册为编译能力
 * @template TSource 实体校验通过后的完整输入类型，须包含公共块外框字段以及固定的 `namespace` 与 `type`
 * @param definition 自定义代码块的标识、校验 schema、可选视觉角色解析与内容组合定义
 * @returns 经 `Object.freeze` 冻结后的同一定义对象；重复传入同一实例可在多个贡献中保持 provider 身份一致
 */
export const defineCodeBlock = <TSource extends IRCodeBlock>(
  definition: CodeBlockDefinition<TSource>,
): CodeBlockDefinition<TSource> => Object.freeze(definition);
