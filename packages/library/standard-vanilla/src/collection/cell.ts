import type { AnyCoreDependencyProvider, CoreProviderKey, IRChild, CompositeInputBinding } from '@retikz/core';
import { pathClipProvider } from '@retikz/extension';
import type { IRCell } from '@retikz/standard/collection';
import { arrayProvider, mapProvider, RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/collection';
import type { InputChild, InputEmbedAuthoringSite, InputEmbedContext } from '@retikz/vanilla';

/**
 * 单元格接受纯文本或根 Scene 的统一 authoring 输入；字符串保留到 Standard IR
 * @template TCell 原始单元格类型，除 content 外的字段保持不变；默认使用 IRCell
 */
export type InputCell<
  TCell extends {
    /** 单元格的文本或单个可归一化绘制子内容 */
    content?: string | IRChild;
  } = IRCell,
> = Omit<TCell, 'content'> & {
  /** 单元格的文本或单个可归一化绘制子内容 */
  content?: string | InputChild;
};

/** JSON 数据可交替嵌套两种结构，根入口装配依赖而不使 provider 相互依赖 */
export const dataCellDependencies = {
  roots: [arrayProvider.key, mapProvider.key],
  providers: [arrayProvider, mapProvider, pathClipProvider],
};

/** 在实际作者槽位归一化单格；只收集需要交回宿主的运行时信息 */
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
