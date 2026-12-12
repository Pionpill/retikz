import type { InputAxes } from '@retikz/standard/presentation';
import { axesProvider, createAxes } from '@retikz/standard/presentation';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import { standardAxesEmbedKind } from '../constants';

/**
 * 坐标轴在 Vanilla 场景中的嵌入适配器
 * @description 在场景归一化阶段将 `InputAxes` 转为坐标轴复合节点，并自动附带坐标轴编译能力所需的依赖提供器
 */
export const axesInputEmbedAdapter: InputEmbedAdapter<InputAxes> = {
  kind: standardAxesEmbedKind,
  lower: props => ({
    node: createAxes(props),
    providerDependencies: { roots: [axesProvider.key], providers: [axesProvider] },
  }),
};

/**
 * 创建可嵌入 Vanilla 场景的坐标轴图元
 * @description 返回的嵌入对象在场景归一化阶段通过 `axesInputEmbedAdapter` 下沉为坐标轴复合节点；若 `input.id` 已指定，会同步作为该嵌入对象的标识
 * @param input 坐标轴的原点、双轴刻度及作用域配置
 * @returns 可直接作为 Vanilla 场景子节点的坐标轴嵌入对象
 */
export const axes = (input: InputAxes): InputEmbed<InputAxes> =>
  embed({
    adapter: axesInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
