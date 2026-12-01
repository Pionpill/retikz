import type { AnyCoreDependencyProvider, CoreProviderKey, CompositeInputBinding } from '@retikz/core';
import type { IRLegendItem, IRLegendTick, InputLegendConfig } from '@retikz/standard/presentation';
import {
  RetikzStandardError,
  RetikzStandardErrorCode,
  createLegend,
  legendProvider,
} from '@retikz/standard/presentation';
import { embed } from '@retikz/vanilla';
import type {
  InputChild,
  InputEmbed,
  InputEmbedAuthoringSite,
  InputEmbedContext,
  InputEmbedAdapter,
} from '@retikz/vanilla';

import { standardLegendEmbedKind } from '../shared/constants';

type InputLegendChild = InputChild;

type InputLegendItemsContent = Omit<Extract<InputLegendConfig['content'], { kind: 'items' }>, 'items'> & {
  items: Array<
    Omit<IRLegendItem, 'sample' | 'label'> & {
      sample: InputLegendChild;
      label?: InputLegendChild;
    }
  >;
};

type InputLegendRampContent = Omit<Extract<InputLegendConfig['content'], { kind: 'ramp' }>, 'sample' | 'ticks'> & {
  sample: InputLegendChild;
  ticks: Array<
    Omit<IRLegendTick, 'label'> & {
      label?: InputLegendChild;
    }
  >;
};

/** Standard Legend 的 framework-neutral authoring 输入 */
export type InputLegend = Omit<InputLegendConfig, 'title' | 'content'> & {
  /** 可选的图例标题，接受文本或绘制子内容 */
  title?: InputLegendChild;
  /** 互斥的离散图例项或连续色带内容 */
  content: InputLegendItemsContent | InputLegendRampContent;
};

type CollectedLegendSlots = Readonly<{
  roots: Array<CoreProviderKey>;
  providers: Array<AnyCoreDependencyProvider>;
  authoringSites: Array<InputEmbedAuthoringSite>;
  runtimeInputs: Array<CompositeInputBinding>;
}>;

/** 在当前根 Scene traversal 中归一化 Legend 的一个必填 slot */
const normalizeLegendSlot = (
  child: InputLegendChild,
  label: string,
  context: InputEmbedContext,
  collected: CollectedLegendSlots,
  path: ReadonlyArray<string | number>,
) => {
  const normalizeChildren = context.normalizeChildren;
  if (normalizeChildren === undefined) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: 'Standard Legend inputs require Kernel Vanilla normalizeScene.',
      details: { operation: 'legendInputEmbedAdapter' },
    });
  }

  const normalized = normalizeChildren([child]);
  if (normalized.children.length !== 1) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: `${label} must normalize to exactly one IRChild.`,
      details: { childCount: normalized.children.length, label },
    });
  }

  collected.roots.push(...normalized.providerDependencies.roots);
  collected.providers.push(...normalized.providerDependencies.providers);
  for (const binding of normalized.runtimeInputs ?? [])
    collected.runtimeInputs.push({ input: binding.input, path: [...path, ...binding.path.slice(1)] });
  collected.authoringSites.push(...normalized.authoringSites);

  return normalized.children[0];
};

/** Standard Legend 的 InputEmbed adapter */
export const legendInputEmbedAdapter: InputEmbedAdapter<InputLegend> = {
  kind: standardLegendEmbedKind,
  lower: (props, context) => {
    const collected: CollectedLegendSlots = { roots: [], providers: [], authoringSites: [], runtimeInputs: [] };
    const { title: sourceTitle, content: sourceContent, ...sourceProps } = props;

    const title =
      sourceTitle === undefined
        ? undefined
        : normalizeLegendSlot(sourceTitle, 'Standard Legend title', context, collected, ['title']);
    const content =
      sourceContent.kind === 'items'
        ? {
            ...sourceContent,
            items: sourceContent.items.map(({ sample, label, ...item }, index) => ({
              ...item,
              sample: normalizeLegendSlot(sample, `Standard Legend item '${item.key}' sample`, context, collected, [
                'content',
                'items',
                index,
                'sample',
              ]),
              ...(label === undefined
                ? {}
                : {
                    label: normalizeLegendSlot(label, `Standard Legend item '${item.key}' label`, context, collected, [
                      'content',
                      'items',
                      index,
                      'label',
                    ]),
                  }),
            })),
          }
        : {
            ...sourceContent,
            sample: normalizeLegendSlot(sourceContent.sample, 'Standard Legend ramp sample', context, collected, [
              'content',
              'sample',
            ]),
            ticks: sourceContent.ticks.map(({ label, ...tick }, index) => ({
              ...tick,
              ...(label === undefined
                ? {}
                : {
                    label: normalizeLegendSlot(label, `Standard Legend tick '${tick.key}' label`, context, collected, [
                      'content',
                      'ticks',
                      index,
                      'label',
                    ]),
                  }),
            })),
          };

    return {
      node: createLegend({
        ...sourceProps,
        ...(title === undefined ? {} : { title }),
        content,
      }),
      providerDependencies: {
        roots: [legendProvider.key, ...collected.roots],
        providers: [legendProvider, ...collected.providers],
      },
      ...(collected.runtimeInputs.length ? { runtimeInputs: collected.runtimeInputs } : {}),
      ...(collected.authoringSites.length === 0 ? {} : { authoringSites: collected.authoringSites }),
    };
  },
};

/** 创建由 legendInputEmbedAdapter 下沉的 Standard Legend embed */
export const legend = (input: InputLegend): InputEmbed<InputLegend> =>
  embed({
    adapter: legendInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
