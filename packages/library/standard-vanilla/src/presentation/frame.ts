import type { IRFrameDescription, InputFrameConfig, IRFrameTitle } from '@retikz/standard/presentation';
import {
  createFrame,
  frameProvider,
  RetikzStandardError,
  RetikzStandardErrorCode,
} from '@retikz/standard/presentation';
import { embed } from '@retikz/vanilla';
import type { InputChild, InputEmbed, InputEmbedAdapter, InputEmbedContribution, InputNode } from '@retikz/vanilla';

import { standardFrameEmbedKind } from '../constants';

/**
 * 以 Vanilla 节点形式提供的画框主标题或辅助说明输入
 * @description 省略由画框自动布局决定的 `position` 与 `aliasIds`，并要求显式提供文本正文，便于在保留节点样式与作者定位信息的同时交由画框统一排版
 */
export type InputFrameHeaderNode = Omit<InputNode, 'position' | 'aliasIds' | 'text'> & {
  /** 标题或辅助说明的必填文本内容 */
  text: NonNullable<InputNode['text']>;
};

/**
 * 在 Vanilla 场景中创建画框的输入配置
 * @description 正文子项支持任意 Vanilla 子内容并在归一化后约束为直接的核心节点；主标题与辅助说明可各自独立选用纯配置对象或待归一化的文本节点
 */
export type InputFrame = Omit<InputFrameConfig, 'children' | 'title' | 'description'> & {
  /** 画框正文区域的子内容列表，经场景归一化后每项必须为直接的核心节点 */
  children: ReadonlyArray<InputChild>;
  /** 可选主标题，可直接传入 `IRFrameTitle` 配置对象，或传入 `InputFrameHeaderNode` 在归一化时提取文本与样式 */
  title?: IRFrameTitle | InputFrameHeaderNode;
  /** 可选辅助说明，可直接传入 `IRFrameDescription` 配置对象，或传入 `InputFrameHeaderNode` 在归一化时提取文本与样式 */
  description?: IRFrameDescription | InputFrameHeaderNode;
};

/** 归一化后允许作为画框正文或标题来源的直接核心节点类型 */
type FrameNode = Extract<InputEmbedContribution['node'], { type: 'node' }>;

/**
 * 判断子项是否为非命名空间复合节点的直接核心节点
 * @param child 待检查的场景子项
 * @returns 当 `child` 为直接核心 `node` 时返回 `true`
 */
const isFrameNode = (child: InputChild): child is FrameNode => child.type === 'node' && !('namespace' in child);

/**
 * 构造可直接序列化的画框主标题配置对象
 * @param input 主标题的文本与样式配置
 * @returns 输入配置的浅拷贝，可直接传入 `InputFrame.title`
 */
export const frameTitle = (input: IRFrameTitle): IRFrameTitle => ({ ...input });

/**
 * 构造可直接序列化的画框辅助说明配置对象
 * @param input 辅助说明的文本与样式配置
 * @returns 输入配置的浅拷贝，可直接传入 `InputFrame.description`
 */
export const frameDescription = (input: IRFrameDescription): IRFrameDescription => ({ ...input });

/**
 * 画框在 Vanilla 场景中的嵌入适配器
 * @description 在 `normalizeScene` 阶段归一化正文子项以及节点形式的主标题与辅助说明，生成画框复合节点并汇总画框与子内容所需的编译依赖提供器和作者定位信息。若未通过 `normalizeScene` 提供 `normalizeChildren`、正文包含非核心节点子项，或节点形式的标题与说明未能归一化为单个含文本的核心节点，下沉时会抛出 `RetikzStandardError`
 */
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

/**
 * 创建可嵌入 Vanilla 场景的画框图元
 * @description 返回的嵌入对象在场景归一化阶段通过 `frameInputEmbedAdapter` 下沉为画框复合节点；若 `input.id` 已指定，会同步作为该嵌入对象的标识
 * @param input 画框的正文节点、可选主标题与辅助说明、边框样式及作用域配置
 * @returns 可直接作为 Vanilla 场景子节点的画框嵌入对象
 */
export const frame = (input: InputFrame): InputEmbed<InputFrame> =>
  embed({
    adapter: frameInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
