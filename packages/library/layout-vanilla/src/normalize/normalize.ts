import type { IRFlexLayoutItem, LayoutGuideInput, IRGridLayoutItem, IROverlayLayoutItem } from '@retikz/layout';
import { RetikzLayoutError, RetikzLayoutErrorCode } from '@retikz/layout';
import type {
  EmbedChildrenNormalizationResult,
  InputChild,
  InputEmbedAuthoringSite,
  InputEmbedContext,
  InputEmbedContribution,
} from '@retikz/vanilla';

type LayoutItem = IRFlexLayoutItem | IRGridLayoutItem | IROverlayLayoutItem;

type CoreProviderContribution = InputEmbedContribution['providerDependencies'];

type InputEmbedAuthoringSites = NonNullable<InputEmbedContribution['authoringSites']>;

/**
 * 合并各布局子项的归一化结果，并重新映射子级运行时输入路径与辅助参考线绑定
 * @template TItem 目标布局子项的 IR 类型
 * @param inputs 原始布局子项配置列表
 * @param normalizedChildren 与 `inputs` 一一对应的子图形归一化结果列表
 * @param guides 可选的布局辅助参考线配置；提供时会作为容器根路径的运行时输入一并收集
 * @returns 包含最终 IR 子项列表、需要向上汇总的 provider 依赖、来源元数据及运行时输入绑定的只读对象
 * @throws {RetikzLayoutError} 某个布局子项的 `child` 归一化后未产出恰好一个 Core 子节点时抛出
 */
const collectLayoutItems = <TItem extends LayoutItem>(
  inputs: ReadonlyArray<Omit<TItem, 'child'> & { child: InputChild }>,
  normalizedChildren: ReadonlyArray<EmbedChildrenNormalizationResult>,
  guides?: LayoutGuideInput,
): Readonly<{
  items: Array<TItem>;
  providerDependencies: CoreProviderContribution;
  authoringSites: InputEmbedAuthoringSites;
  runtimeInputs: NonNullable<InputEmbedContribution['runtimeInputs']>;
}> => {
  const items: Array<TItem> = [];
  const roots: Array<CoreProviderContribution['roots'][number]> = [];
  const providers: Array<CoreProviderContribution['providers'][number]> = [];
  const authoringSites: Array<InputEmbedAuthoringSite> = [];
  const runtimeInputs: Array<NonNullable<InputEmbedContribution['runtimeInputs']>[number]> = [];

  if (guides !== undefined) runtimeInputs.push({ path: [], input: { guides } });

  for (const [index, input] of inputs.entries()) {
    const { child, ...item } = input;
    void child;
    const normalized = normalizedChildren[index];
    if (normalized.children.length !== 1) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.AuthoringInvalid,
        message: 'Layout LayoutItem must normalize to exactly one Core child',
        details: { childCount: normalized.children.length },
      });
    }

    roots.push(...normalized.providerDependencies.roots);
    providers.push(...normalized.providerDependencies.providers);
    authoringSites.push(...normalized.authoringSites);

    for (const binding of normalized.runtimeInputs ?? [])
      runtimeInputs.push({ ...binding, path: ['children', items.length, 'child', ...binding.path.slice(1)] });
    items.push({ ...item, child: normalized.children[0] } as TItem);
  }

  return Object.freeze({
    items,
    providerDependencies: Object.freeze({ roots: Object.freeze(roots), providers: Object.freeze(providers) }),
    authoringSites: Object.freeze(authoringSites),
    runtimeInputs: Object.freeze(runtimeInputs),
  });
};

/**
 * 将 Vanilla 布局子项中的 `child` 输入归一化为 Core IR 节点，并汇总子级依赖与运行时输入
 * @template TItem 目标布局子项的 IR 类型，保留布局字段并将 `child` 转换为 Core IR 节点
 * @param inputs 待归一化的布局子项列表；省略时按空数组处理
 * @param context 当前场景归一化提供的嵌入上下文，需包含 `normalizeChildren` 回调
 * @param guides 可选的布局辅助参考线配置；提供后会作为当前容器的运行时输入向外透传
 * @returns 包含归一化后的布局子项 IR 列表、子级 provider 依赖、来源元数据及运行时输入绑定的只读对象
 * @throws {RetikzLayoutError} 嵌入上下文缺少 `normalizeChildren`，或某个布局子项未归一化为恰好一个 Core 子节点时抛出
 */
export const normalizeLayoutItems = <TItem extends LayoutItem>(
  inputs: ReadonlyArray<Omit<TItem, 'child'> & { child: InputChild }> | undefined,
  context: InputEmbedContext,
  guides?: LayoutGuideInput,
): ReturnType<typeof collectLayoutItems<TItem>> => {
  const normalizeChildren = context.normalizeChildren;
  if (normalizeChildren === undefined)
    throw new RetikzLayoutError({
      code: RetikzLayoutErrorCode.AuthoringInvalid,
      message: 'Layout inputs require Kernel Vanilla normalizeScene.',
      details: { operation: 'normalizeLayoutItems' },
    });

  const items = inputs ?? [];

  return collectLayoutItems(
    items,
    items.map(input => normalizeChildren([input.child])),
    guides,
  );
};
