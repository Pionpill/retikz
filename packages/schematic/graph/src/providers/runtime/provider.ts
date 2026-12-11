import type { GraphDefinitionOptions } from '../../contract';
import type { GraphDefinitionRegistries } from './options';
import { mergeGraphDefinitionOptions, resolveGraphDefinitionOptions } from './options';

/**
 * 合并全部 Graph 运行时提供者贡献并构建共享注册表
 *
 * @param contributions 各宿主或嵌入节点提交的扩展定义集合
 * @returns 合并并校验完成的 Graph 注册表集合
 * @throws {RetikzGraphError} 存在定义冲突、重复注册或无效引用时抛出对应错误码
 */
export const resolveGraphRuntimeOptions = (
  contributions: ReadonlyArray<GraphDefinitionOptions>,
): GraphDefinitionRegistries => resolveGraphDefinitionOptions(mergeGraphDefinitionOptions(contributions));
