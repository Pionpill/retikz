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

import { standardLegendEmbedKind } from '../constants';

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

/**
 * 在 Vanilla 场景中创建图例的输入配置
 * @description 允许在标题、离散图例项的样本与标签、以及连续色带的样本与刻度标签等插槽中直接传入任意 Vanilla 子内容，由场景归一化阶段统一展开为可序列化的子节点
 */
export type InputLegend = Omit<InputLegendConfig, 'title' | 'content'> & {
  /** 可选的图例标题，接受任意可归一化为单个子节点的文本或绘制内容 */
  title?: InputLegendChild;
  /** 图例主体内容，按 `kind` 互斥选择离散图例项列表（`'items'`）或连续色带（`'ramp'`） */
  content: InputLegendItemsContent | InputLegendRampContent;
};

/** 归一化图例各个内容插槽时累积的编译依赖、作者定位与运行时输入绑定 */
type CollectedLegendSlots = Readonly<{
  roots: Array<CoreProviderKey>;
  providers: Array<AnyCoreDependencyProvider>;
  authoringSites: Array<InputEmbedAuthoringSite>;
  runtimeInputs: Array<CompositeInputBinding>;
}>;

/**
 * 在当前场景归一化上下文中归一化图例的单个内容插槽，并将该插槽的编译依赖、运行时输入路径映射与作者定位信息追加到累积结果中
 * @param child 插槽中的 Vanilla 子内容
 * @param label 用于错误提示的插槽可读名称
 * @param context 由场景归一化传入的嵌入下沉上下文
 * @param collected 用于收集所有插槽依赖与元数据的累积对象
 * @param path 该插槽在最终图例 IR 节点中的属性路径，用于重映射子内容的运行时输入路径
 * @returns 归一化后的单个子节点
 * @throws {RetikzStandardError} 缺少 `context.normalizeChildren` 或该插槽未归一化为恰好一个子节点时抛出
 */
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

/**
 * 图例在 Vanilla 场景中的嵌入适配器
 * @description 在 `normalizeScene` 阶段依次归一化标题与主体各内容插槽（离散项的样本与标签，或连续色带的样本与刻度标签），构造图例复合节点并汇总图例及各插槽的编译依赖提供器、路径重映射后的运行时输入绑定与作者定位信息。若未通过 `normalizeScene` 提供 `normalizeChildren`，或任一插槽未能归一化为恰好一个子节点，下沉时会抛出 `RetikzStandardError`
 */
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

/**
 * 创建可嵌入 Vanilla 场景的图例图元
 * @description 返回的嵌入对象在场景归一化阶段通过 `legendInputEmbedAdapter` 下沉为图例复合节点；若 `input.id` 已指定，会同步作为该嵌入对象的标识
 * @param input 图例的布局、标题、离散项或连续色带内容及样式配置
 * @returns 可直接作为 Vanilla 场景子节点的图例嵌入对象
 */
export const legend = (input: InputLegend): InputEmbed<InputLegend> =>
  embed({
    adapter: legendInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
