import type { CompositeCompileContext } from '@retikz/core';
import { resolveBoxSpacing } from '@retikz/core';
import { intrinsicLayoutProposal, requiredLayoutProbe } from '@retikz/layout';
import type { BoundsInsets, BoundsRect } from '@retikz/math';

import type { GraphDefinitionOptions } from '../../contract';
import type { GraphDefinitionRegistries } from '../../providers';
import { resolveGraphDefinitionOptions } from '../../providers';
import type { CanonicalGroup } from '../../resolve';
import { resolveGroup } from '../../resolve';
import type { IRGroup } from '../../schemas';
import { lowerGroupCaptionComposition, groupPaddingOf } from './lower';

/** 分组外框的最小尺寸与正文区域内缩度量，供自动布局计算分组边界 */
export type GroupShellMetrics = Readonly<{
  /** 分组外框所需的最小宽高（包含内边距与标题区） */
  minimumSize: Readonly<Pick<BoundsRect, 'width' | 'height'>>;
  /** 正文内容区到分组外框四边的内缩量 */
  contentInsets: Readonly<BoundsInsets>;
}>;

/** 基于规范分组与当前编译上下文计算外框最小尺寸及正文内缩 */
const groupShellMetrics = (group: CanonicalGroup, context: CompositeCompileContext): GroupShellMetrics => {
  const padding = resolveBoxSpacing(groupPaddingOf(group), 0);
  const caption = lowerGroupCaptionComposition(group.source);
  const captionSize =
    caption === undefined
      ? { width: 0, height: 0 }
      : requiredLayoutProbe(context, caption.child, intrinsicLayoutProposal('natural')).slotSize;
  const captionHeightWithGap = caption === undefined ? 0 : captionSize.height + caption.bodyGap;
  const contentInsets = {
    top: padding.top + (caption?.side === 'top' ? captionHeightWithGap : 0),
    right: padding.right,
    bottom: padding.bottom + (caption?.side === 'bottom' ? captionHeightWithGap : 0),
    left: padding.left,
  };

  return {
    minimumSize: {
      width: captionSize.width + padding.left + padding.right,
      height: captionHeightWithGap + padding.top + padding.bottom,
    },
    contentInsets,
  };
};

/**
 * 基于已解析的 Graph 注册表测量分组外框的最小尺寸与正文内缩
 *
 * @param source 待测量的分组 IR
 * @param context 当前复合组件编译上下文
 * @param options 已校验的 Graph 扩展注册表集合
 * @returns 分组外框度量结果
 */
export const measureResolvedGroupShell = (
  source: IRGroup,
  context: CompositeCompileContext,
  options: GraphDefinitionRegistries,
): GroupShellMetrics => groupShellMetrics(resolveGroup(source, options, context.theme), context.withScope(source));

/**
 * 测量分组外框的最小尺寸与正文内缩，自动依据分组的标题区、内边距与外框配置计算
 *
 * @param source 待测量的分组 IR
 * @param context 当前复合组件编译上下文
 * @param options 可选的 Graph 扩展定义配置，默认仅使用内置注册表
 * @returns 分组外框度量结果
 */
export const measureGroupShell = (
  source: IRGroup,
  context: CompositeCompileContext,
  options: GraphDefinitionOptions = {},
): GroupShellMetrics => measureResolvedGroupShell(source, context, resolveGraphDefinitionOptions(options));

export { createGroupBodyAllocation } from './allocation';
