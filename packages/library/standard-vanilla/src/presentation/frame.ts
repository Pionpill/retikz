import type {
  InputFrameDescription,
  InputFrameConfig,
  InputFrameTitle,
  IRFrameDescription,
  IRFrameTitle,
} from '@retikz/standard/presentation';
import {
  createFrame,
  frameProvider,
  RetikzStandardError,
  RetikzStandardErrorCode,
} from '@retikz/standard/presentation';
import { embed } from '@retikz/vanilla';
import type { InputChild, InputEmbed, InputEmbedAdapter, InputEmbedContribution, InputNode } from '@retikz/vanilla';

import { standardFrameEmbedKind } from '../shared/constants';

/** 带作者元数据的标题输入；标题正文必需，位置由 Frame 决定 */
export type InputFrameHeaderNode = Omit<InputNode, 'position' | 'aliasIds' | 'text'> & {
  text: NonNullable<InputNode['text']>;
};

/** 每个 header 只有一个来源，可独立选择稀疏配置或待归一化的 Node */
export type InputFrame = Omit<InputFrameConfig, 'children' | 'title' | 'description'> & {
  children: ReadonlyArray<InputChild>;
  title?: InputFrameTitle | InputFrameHeaderNode;
  description?: InputFrameDescription | InputFrameHeaderNode;
};

/** 判断 Frame body child 是否为直接 Core Node */
type FrameNode = Extract<InputEmbedContribution['node'], { type: 'node' }>;

const isFrameNode = (child: InputChild): child is FrameNode => child.type === 'node' && !('namespace' in child);

/** 创建 JSON-safe 的 Frame 主标题输入 */
export const frameTitle = (input: InputFrameTitle): IRFrameTitle => ({ ...input });

/** 创建 JSON-safe 的 Frame 辅助说明输入 */
export const frameDescription = (input: InputFrameDescription): IRFrameDescription => ({ ...input });

/** Standard Frame 的 InputEmbed adapter */
export const frameInputEmbedAdapter: InputEmbedAdapter<InputFrame> = {
  kind: standardFrameEmbedKind,
  lower: (props, context) => {
    const { children, title: sourceTitle, description: sourceDescription, id, ...input } = props;
    const normalizeChildren = context.normalizeChildren;
    if (normalizeChildren === undefined) {
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.AuthoringInvalid,
        message: 'Standard Frame inputs require Kernel Vanilla normalizeScene.',
        details: { operation: 'frameInputEmbedAdapter' },
      });
    }

    const normalizedChildren = normalizeChildren(children);
    if (!normalizedChildren.children.every(isFrameNode)) {
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.AuthoringInvalid,
        message: 'Standard Frame only accepts direct Node children.',
        details: { childCount: normalizedChildren.children.length },
      });
    }

    const frameChildren = normalizedChildren.children.filter(isFrameNode);
    const sites = [...normalizedChildren.authoringSites];
    const normalizeHeader = (header: InputFrame['title'], field: 'title' | 'description') => {
      if (header === undefined || !('type' in header)) return header;
      const normalized = normalizeChildren([header]);
      const node = normalized.children[0];
      if (normalized.children.length !== 1 || !isFrameNode(node) || node.text === undefined)
        throw new RetikzStandardError({
          code: RetikzStandardErrorCode.AuthoringInvalid,
          message: `Frame ${field} requires exactly one text-bearing Node.`,
          details: { header: field },
        });
      sites.push(...normalized.authoringSites);
      const { type, position, aliasIds, text, ...properties } = node;
      void type;
      void position;
      void aliasIds;
      return { ...properties, text };
    };
    const title = normalizeHeader(sourceTitle, 'title');
    const description = normalizeHeader(sourceDescription, 'description');

    return {
      node: createFrame({
        ...input,
        ...(id === undefined ? {} : { id }),
        children: frameChildren,
        ...(title === undefined ? {} : { title }),
        ...(description === undefined ? {} : { description }),
      }),
      providerDependencies: {
        roots: [frameProvider.key, ...normalizedChildren.providerDependencies.roots],
        providers: [frameProvider, ...normalizedChildren.providerDependencies.providers],
      },
      ...(sites.length === 0 ? {} : { authoringSites: sites }),
    };
  },
};

/** 创建由 frameInputEmbedAdapter 下沉的 Standard Frame embed */
export const frame = (input: InputFrame): InputEmbed<InputFrame> =>
  embed({
    adapter: frameInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
