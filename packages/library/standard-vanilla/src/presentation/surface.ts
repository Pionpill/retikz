import { pathClipProvider } from '@retikz/extension';
import type { IRSurface } from '@retikz/standard/presentation';
import {
  createSurface,
  RetikzStandardError,
  RetikzStandardErrorCode,
  surfaceProvider,
} from '@retikz/standard/presentation';
import { embed } from '@retikz/vanilla';
import type { InputChild, InputEmbed, InputEmbedAdapter, EmbedChildrenNormalizationResult } from '@retikz/vanilla';

import { standardSurfaceEmbedKind } from '../constants';

/** 承托面板唯一子内容的输入类型，接受任意可参与 Vanilla 场景归一化的子节点 */
export type InputSurfaceChild = InputChild;

/**
 * 在 Vanilla 场景中创建承托面板的输入配置
 * @description 定义面板的背景、边框、内边距与裁剪等表现属性以及所包裹的唯一子内容，可显式指定持久化到节点与底层作用域上的标识
 */
export type InputSurface = Omit<IRSurface, 'namespace' | 'type' | 'child' | 'id'> & {
  /** 可选的显式标识，既用作嵌入对象标识，也会持久化到生成的承托面板复合节点与底层作用域上 */
  id?: string;
  /** 承托面板包裹的唯一子内容，在场景归一化阶段展开并自动收集其编译依赖与运行时输入 */
  child: InputSurfaceChild;
};

/**
 * 标注并原样返回承托面板的唯一子内容输入
 * @description 该函数在运行时直接透传传入的子节点，便于在配置对象外独立声明并借助类型检查约束承托面板的唯一子内容
 * @param child 将由承托面板包裹的 Vanilla 子内容
 * @returns 与参数相同的子内容引用
 */
export const surfaceChild = (child: InputSurfaceChild): InputSurfaceChild => child;

/**
 * 将已归一化的唯一子内容组装为承托面板的嵌入下沉结果
 * @param props 承托面板的原始输入配置
 * @param normalized 唯一子内容经场景归一化后的结果
 * @returns 包含承托面板复合节点、路径重映射后的运行时输入、依赖提供器与作者定位信息的下沉结果
 * @throws {RetikzStandardError} 归一化后的子节点数量不为 `1` 时抛出
 */
const createSurfaceContribution = (props: InputSurface, normalized: EmbedChildrenNormalizationResult) => {
  const { child, id, ...input } = props;
  void child;
  if (normalized.children.length !== 1)
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: 'Standard Surface requires exactly one normalized child.',
      details: { childCount: normalized.children.length },
    });

  return {
    node: createSurface({
      namespace: 'standard',
      type: 'surface',
      ...input,
      ...(id === undefined ? {} : { id }),
      child: normalized.children[0],
    }),
    runtimeInputs: normalized.runtimeInputs?.map(binding => ({
      ...binding,
      path: ['child', ...binding.path.slice(1)],
    })),
    providerDependencies: {
      roots: [surfaceProvider.key, ...normalized.providerDependencies.roots],
      providers: [surfaceProvider, pathClipProvider, ...normalized.providerDependencies.providers],
    },
    ...(normalized.authoringSites.length === 0 ? {} : { authoringSites: normalized.authoringSites }),
  };
};

/**
 * 承托面板在 Vanilla 场景中的嵌入适配器
 * @description 在 `normalizeScene` 阶段归一化唯一子内容，生成承托面板复合节点，并自动附带承托面板、路径裁剪及子内容所需的编译依赖提供器、重映射路径后的运行时输入绑定与作者定位信息。若未通过 `normalizeScene` 提供 `normalizeChildren`，或子内容未能归一化为恰好一个子节点，下沉时会抛出 `RetikzStandardError`
 */
export const surfaceInputEmbedAdapter: InputEmbedAdapter<InputSurface> = {
  kind: standardSurfaceEmbedKind,
  lower: (props, context) => {
    const { child } = props;
    const normalizeChildren = context.normalizeChildren;
    if (normalizeChildren === undefined) {
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.AuthoringInvalid,
        message: 'Standard Surface inputs require Kernel Vanilla normalizeScene.',
        details: { operation: 'surfaceInputEmbedAdapter' },
      });
    }

    const normalized = normalizeChildren([child]);

    return createSurfaceContribution(props, normalized);
  },
};

/**
 * 创建可嵌入 Vanilla 场景的承托面板图元
 * @description 返回的嵌入对象在场景归一化阶段通过 `surfaceInputEmbedAdapter` 下沉为承托面板复合节点；若 `input.id` 已指定，会同步作为该嵌入对象的标识
 * @param input 承托面板的外观、裁剪、内边距配置与唯一子内容
 * @returns 可直接作为 Vanilla 场景子节点的承托面板嵌入对象
 */
export const surface = (input: InputSurface): InputEmbed<InputSurface> =>
  embed({
    adapter: surfaceInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
