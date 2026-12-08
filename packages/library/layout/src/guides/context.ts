import { createCompositeContextKey, createContractViolationError } from '@retikz/core';
import type { CompositeCompileContext, CompositeContextKey, CompositeBoundChild } from '@retikz/core';

import type { LayoutGuideInput, LayoutGuides } from './contract';

export const layoutGuideKey: CompositeContextKey<LayoutGuides> =
  createCompositeContextKey<LayoutGuides>('layout/guides');

/** 校验精确实例的运行时辅助框输入 */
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

/** 在求值前绑定，试测、正式布局和重放共用同一画法 */
export const selectLayoutChild = (context: CompositeCompileContext, index: number): CompositeBoundChild => {
  const child = context.selectSourceChild(['children', index, 'child']);
  const guides = localLayoutGuides(context)?.guides;
  return typeof guides === 'object' && guides.scope === 'subtree'
    ? context.provideContext(child, layoutGuideKey, guides.draw)
    : child;
};
