import type { AnyCoreDependencyProvider, CoreProviderKey, IRChild, CompositeInputBinding } from '@retikz/core';
import { pathClipProvider } from '@retikz/extension';
import type { IRCell } from '@retikz/standard/collection';
import { arrayProvider, mapProvider, RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/collection';
import type { InputChild, InputEmbedAuthoringSite, InputEmbedContext } from '@retikz/vanilla';

/**
 * 集合单元格的 Vanilla 输入类型，将单元格 `content` 扩展为支持纯文本或任意 Vanilla 绘制节点
 * @description 纯文本会直接保留到 Standard IR 中；Vanilla 绘制节点会在场景归一化阶段转换为 Core IR
 * @template TCell 基础单元格类型，除 `content` 外的其余字段保持不变，默认使用 `IRCell`
 */
export type InputCell<
  TCell extends {
    /** 单元格显示的纯文本或单个 Core IR 绘制节点 */
    content?: string | IRChild;
  } = IRCell,
> = Omit<TCell, 'content'> & {
  /** 单元格显示的纯文本或单个 Vanilla 绘制节点 */
  content?: string | InputChild;
};

/**
 * 数据展开模式（`data`）共用的基础 provider 依赖集合
 * @description JSON 数据展开时可能交替嵌套数组与键值表结构，因此在集合适配器入口统一装配 `arrayProvider`、`mapProvider` 与 `pathClipProvider`
 */
export const dataCellDependencies = {
  roots: [arrayProvider.key, mapProvider.key],
  providers: [arrayProvider, mapProvider, pathClipProvider],
};

/**
 * 创建集合单元格归一化收集器，将各单元格中嵌入的 Vanilla 子图元转换为 Core IR 并汇总宿主依赖
 * @description 收集器内置所属集合的 `provider` 与 `pathClipProvider`，在逐格归一化时自动合并嵌套 provider 依赖、
 * 作者位置信息，并将嵌套运行时输入路径重映射到单元格的 `[...path, 'content', ...]` 位置。
 * 若单元格的绘制内容归一化后未恰好产生一个子节点，对应归一化方法会抛出 `AuthoringInvalid` 类型的 `RetikzStandardError`
 * @param context 宿主场景归一化上下文，必须提供 `normalizeChildren`
 * @param provider 当前集合组件对应的 Core 依赖 provider
 * @returns 包含单元格归一化方法（`normalize`、`normalizeObject`）及累计依赖与运行时信息的收集器对象
 * @throws 当 `context.normalizeChildren` 未提供时抛出 `RetikzStandardError`（错误码 `AuthoringInvalid`）
 */
export const createCellCollector = (context: InputEmbedContext, provider: AnyCoreDependencyProvider) => {
  const roots: Array<CoreProviderKey> = [provider.key];
  const providers: Array<AnyCoreDependencyProvider> = [provider, pathClipProvider];
  const authoringSites: Array<InputEmbedAuthoringSite> = [];
  const runtimeInputs: Array<CompositeInputBinding> = [];
  const normalizeChildren = context.normalizeChildren;
  if (!normalizeChildren)
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: 'Collection cells require Kernel Vanilla normalizeScene.',
      details: { operation: 'normalizeCells' },
    });
  const normalizeObject = <TCell extends { content?: string | InputChild }>(
    cell: TCell,
    path: ReadonlyArray<string | number>,
  ): Omit<TCell, 'content'> & { content?: string | IRChild } => {
    const { content, ...props } = cell;
    if (content === undefined) return props;
    if (typeof content === 'string') return { ...props, content };
    const normalized = normalizeChildren([content]);
    if (normalized.children.length !== 1)
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.AuthoringInvalid,
        message: 'Each cell must contain exactly one drawable child.',
        details: { path: [...path], childCount: normalized.children.length },
      });
    roots.push(...normalized.providerDependencies.roots);
    providers.push(...normalized.providerDependencies.providers);
    authoringSites.push(...normalized.authoringSites);
    for (const binding of normalized.runtimeInputs ?? [])
      runtimeInputs.push({ input: binding.input, path: [...path, 'content', ...binding.path.slice(1)] });
    return { ...props, content: normalized.children[0] };
  };
  const normalize = <TCell extends { content?: string | InputChild }>(
    cell: string | TCell,
    path: ReadonlyArray<string | number>,
  ) => (typeof cell === 'string' ? cell : normalizeObject(cell, path));
  return { normalize, normalizeObject, providerDependencies: { roots, providers }, authoringSites, runtimeInputs };
};
