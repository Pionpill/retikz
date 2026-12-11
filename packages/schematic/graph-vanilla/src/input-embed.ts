import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

/**
 * 封装 Graph 嵌入节点，并在提供显式 `id` 时透传给 Vanilla 嵌入标识
 *
 * @template TProps 嵌入节点携带的配置对象类型
 * @param adapter 对应的嵌入节点适配器
 * @param props 传入适配器的节点配置
 * @param id 可选的显式元素标识
 * @returns 构造完成的 Vanilla 嵌入节点
 */
export const createGraphInputEmbed = <TProps>(
  adapter: InputEmbedAdapter<TProps>,
  props: TProps,
  id: string | undefined,
): InputEmbed<TProps> =>
  embed({
    adapter,
    ...(id === undefined ? {} : { id }),
    props,
  });
