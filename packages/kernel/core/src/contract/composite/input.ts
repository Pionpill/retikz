import type { PropertyPath } from '@retikz/foundation';
import { encodePropertyPath, hasPropertyPathPrefix, readPropertyPath, jsonStructuralEquals } from '@retikz/foundation';

import { RetikzCoreError, RetikzCoreErrorCode } from '../../error';
import type { IRChild, IRScene } from '../../schemas';

/** 单个复合组件实例的同步运行时输入绑定 */
export type CompositeInputBinding = Readonly<{
  /** 相对所绑定场景源数据的属性路径 */
  path: PropertyPath;
  /** 由领域组件在编译期间只读借用的运行时值 */
  input: unknown;
}>;

declare const compositeInputBindingsBrand: unique symbol;

/** 与完整场景源数据配对、不会进入 JSON 的运行时输入绑定句柄 */
export type CompositeInputBindings = Readonly<{ [compositeInputBindingsBrand]: never }>;

declare const compositeBoundChildBrand: unique symbol;

/** 仅限当前编译回调使用的子项句柄，可重复测量但最多放置一次 */
export type CompositeBoundChild = Readonly<{ [compositeBoundChildBrand]: never }>;

/** 作者原始子树与生成子树之间的相对槽位映射 */
export type CompositeSlotTransfer = Readonly<{
  /** 相对当前复合组件源数据的路径 */
  from: PropertyPath;
  /** 相对生成子项的路径 */
  to: PropertyPath;
}>;

/** 复合组件编译时读取和转交运行时输入的上下文 */
export type CompositeRuntimeInputContext = Readonly<{
  /** 当前复合组件实例绑定的同步运行时输入；未绑定时为 `undefined` */
  runtimeInput: unknown;
  /** 从当前复合组件源数据中选择作者子项，并整体转交其子树绑定 */
  selectSourceChild: (path: PropertyPath) => CompositeBoundChild;
  /** 按显式槽位映射将作者子树绑定转交给新生成的子项，不复制输入值 */
  transferChild: (child: IRChild, slots: ReadonlyArray<CompositeSlotTransfer>) => CompositeBoundChild;
  /** 为生成的子项显式附加相对该子项的运行时绑定 */
  bindChild: (child: IRChild, bindings: ReadonlyArray<CompositeInputBinding>) => CompositeBoundChild;
}>;

/** 编译内部使用的 Source 子树及稀疏输入 */
export type CompositeInputScope = Readonly<{
  /** 当前原始 Source 子树 */
  source: unknown;
  /** 当前子树在原始 Source 中的位置；根节点省略 */
  sourcePath?: PropertyPath;
  /** 相对当前 Source 子树的绑定 */
  bindings: ReadonlyArray<CompositeInputBinding>;
}>;

/** 绑定句柄与原始 Source 及其绑定的配对关系 */
const inputScopeMap = new WeakMap<CompositeInputBindings, CompositeInputScope>();

/** 精确读取 Source 路径，不使用继承属性或模糊字段匹配 */
const readSourceAtPath = (source: unknown, path: PropertyPath): unknown => {
  const target = readPropertyPath(source, path);
  if (target === undefined)
    throw new RetikzCoreError(
      RetikzCoreErrorCode.ContractViolation,
      `Composite input path ${encodePropertyPath(path)} does not exist in Source`,
    );
  return target;
};

/** 校验绑定路径并借用原始 Source 和绑定集合 */
export const captureCompositeInputScope = (
  source: IRScene | IRChild,
  bindings: ReadonlyArray<CompositeInputBinding>,
): CompositeInputScope => {
  /** 本次捕获中已绑定的精确路径，用序列化形式检测重复 */
  const boundPaths = new Set<string>();
  for (const binding of bindings) {
    const key = encodePropertyPath(binding.path);
    if (boundPaths.has(key))
      throw new RetikzCoreError(RetikzCoreErrorCode.ContractViolation, `Duplicate composite input path ${key}`);

    boundPaths.add(key);
    const target = readSourceAtPath(source, binding.path);
    if (target === null || typeof target !== 'object' || !('namespace' in target) || !('type' in target))
      throw new RetikzCoreError(
        RetikzCoreErrorCode.ContractViolation,
        `Composite input path ${key} must select a composite Source`,
      );
  }

  return { source, bindings };
};

/** 在 Source parse/capture 前检查完整配对，并返回内部子树视图 */
export const resolveCompositeInputScope = (
  source: IRScene,
  inputs: CompositeInputBindings | undefined,
): CompositeInputScope => {
  if (inputs === undefined) return { source, bindings: [] };

  const scope = inputScopeMap.get(inputs);
  if (scope === undefined || !jsonStructuralEquals(scope.source, source))
    throw new RetikzCoreError(
      RetikzCoreErrorCode.ContractViolation,
      'Composite input bindings do not match this Source',
    );

  return scope;
};

/** 从原始 Source 选择子树，并将其绑定重定位到局部路径 */
export const selectCompositeInputScope = (scope: CompositeInputScope, path: PropertyPath): CompositeInputScope => ({
  source: readSourceAtPath(scope.source, path),
  sourcePath: [...(scope.sourcePath ?? []), ...path],
  bindings: scope.bindings
    .filter(binding => hasPropertyPathPrefix(binding.path, path))
    .map(binding => ({ path: binding.path.slice(path.length), input: binding.input })),
});

/**
 * 为完整场景源数据创建复合组件运行时输入绑定句柄
 * @description 调用方须在绑定句柄使用期间保持 `source`、绑定路径与输入对象稳定
 * @param source 完整场景源数据
 * @param bindings 各复合组件路径对应的运行时输入列表
 * @returns 冻结的绑定句柄，可传给编译配置
 * @throws 路径不存在、重复绑定或目标不是复合组件时抛出 `RetikzCoreError`
 */
export const createCompositeInputBindings = (
  source: IRScene,
  bindings: ReadonlyArray<CompositeInputBinding>,
): CompositeInputBindings => {
  const scope = captureCompositeInputScope(source, bindings);
  const handle = Object.freeze({}) as CompositeInputBindings;
  inputScopeMap.set(handle, scope);

  return handle;
};
