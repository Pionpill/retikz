import type { IRNode } from '@retikz/core';

/** 普通 Core Node 的文字角色配置 */
export type BlockTextOptions = Omit<IRNode, 'type' | 'text'> & {
  /** 直接交给 Core 文字测量与编译的内容 */
  text: NonNullable<IRNode['text']>;
};
