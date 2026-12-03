import type { AnyPathDefinition, PathDefinitionCompileContext } from '../contract';
import { definePath } from '../contract';
import type { IRPathBase } from '../schemas';
import { BuiltinPath, StrokePathSchema } from '../schemas';
import { createProviderRegistry } from './registry';

/** 内置描边只原样返回宿主结果，不向扩展暴露其中的可变对象 */
export const compileBuiltinStroke = (context: PathDefinitionCompileContext) => context.emitStroke();

/** 标准描边 path：复用 core 的 stroke emission */
const strokePath = definePath<IRPathBase>({
  name: BuiltinPath.Stroke,
  schema: StrokePathSchema,
  compile: compileBuiltinStroke,
});

/** 内置 path provider 注册项 */
export const BUILTIN_PATHS: ReadonlyMap<string, AnyPathDefinition> = new Map([[strokePath.name, strokePath]]);

const keyOfPath = (definition: AnyPathDefinition): string => definition.name;

/**
 * 构建路径（path）定义注册表（内置描边路径先注册，自定义路径后注册）
 * @param paths 可选的自定义路径定义列表
 * @returns 按名称索引的只读路径注册表
 * @throws 存在重复名称时抛出 `RetikzCoreError`
 */
export const resolvePathRegistry = (paths?: ReadonlyArray<AnyPathDefinition>): ReadonlyMap<string, AnyPathDefinition> =>
  createProviderRegistry({
    capability: 'path',
    builtins: BUILTIN_PATHS,
    custom: paths,
    keyOf: keyOfPath,
  });
