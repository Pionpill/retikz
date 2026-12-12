import { createCompositeContextKey, createContractViolationError } from '@retikz/core';
import type { CompositeCompileContext, CompositeContextKey, CompositeBoundChild } from '@retikz/core';

import type { LayoutGuideInput, LayoutGuides } from './contract';

/** 用于在子树范围内向后代布局容器传递辅助线绘制函数的复合组件上下文键 */
export const layoutGuideKey: CompositeContextKey<LayoutGuides> =
  createCompositeContextKey<LayoutGuides>('layout/guides');

/**
 * 读取并校验当前布局容器实例上的运行时辅助框输入配置
 * @param context 当前复合组件的编译上下文
 * @returns 解析后的辅助框与配色索引输入对象；当运行时输入不是对象时返回 `undefined`
 * @throws 当 `guides` 既非绘制函数也非包含合法 `draw` 与 `scope` 的配置对象时抛出契约违例错误
 */
export const localLayoutGuides = (context: CompositeCompileContext) => {
  const raw = context.runtimeInput;
  const input =
    typeof raw === 'object' && raw !== null ? (raw as { guides?: LayoutGuideInput; colorIndex?: number }) : undefined;
  const guides: unknown = input?.guides;
  if (
    guides !== undefined &&
    typeof guides !== 'function' &&
    (typeof guides !== 'object' ||
      guides === null ||
      !('draw' in guides) ||
      typeof guides.draw !== 'function' ||
      ('scope' in guides && guides.scope !== undefined && guides.scope !== 'self' && guides.scope !== 'subtree'))
  ) {
    throw createContractViolationError('Layout guides require a drawing function and a valid scope.');
  }
  return input;
};

/**
 * 绑定布局容器指定索引处的直属子项，并在子树模式开启时向下透传辅助线绘制函数
 * @description 在测量前完成上下文绑定，确保试测、正式布局与重放阶段使用一致的辅助线画法
 * @param context 当前复合组件的编译上下文
 * @param index 子项在容器 `children` 列表中的零基索引
 * @returns 已绑定源路径及可选辅助线上下文的子项句柄
 * @throws 当当前容器的运行时 `guides` 配置不合法时抛出契约违例错误
 */
export const selectLayoutChild = (context: CompositeCompileContext, index: number): CompositeBoundChild => {
  const child = context.selectSourceChild(['children', index, 'child']);
  const guides = localLayoutGuides(context)?.guides;
  return typeof guides === 'object' && guides.scope === 'subtree'
    ? context.provideContext(child, layoutGuideKey, guides.draw)
    : child;
};
