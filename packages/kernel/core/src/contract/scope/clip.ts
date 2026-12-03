import type { ZodType } from 'zod';

import type { IRClip } from '../../schemas';
import type { SceneClipPath } from '../scene';

/** 生成裁剪路径时可用的上下文 */
export type ClipLowerContext = {
  /** 与当前编译共享的精度取整函数 */
  round: (value: number) => number;
  /** 生成子裁剪声明的路径 */
  lower: (clip: IRClip) => SceneClipPath;
};

/**
 * 裁剪能力定义
 * @template TClip 经 schema 解析的裁剪声明类型，决定 kind 和 lower 回调的输入；默认使用 IRClip
 */
export type ClipDefinition<TClip extends IRClip = IRClip> = Readonly<{
  /** 裁剪名称，与输入的 kind 一致 */
  kind: TClip['kind'];
  /** 校验裁剪声明 */
  schema: ZodType<TClip>;
  /** 将裁剪声明转换为路径 */
  lower: (clip: TClip, context: ClipLowerContext) => SceneClipPath;
}>;

/**
 * 创建可注册的裁剪能力定义，保留定义时的裁剪声明类型检查
 * @template TClip 经 schema 解析的裁剪声明类型
 * @param definition 裁剪类型标识、schema 与路径生成回调
 * @returns 类型转换为可存入注册表的 `ClipDefinition`
 */
export const defineClip = <TClip extends IRClip>(definition: ClipDefinition<TClip>): ClipDefinition =>
  definition as unknown as ClipDefinition;
