import { formatPropertyPath } from '@retikz/foundation';
import { DEG_TO_RAD } from '@retikz/math';

import { LayoutAxisProposalKind, LayoutIntrinsicMode } from '../../contract';
import { RetikzCoreError, RetikzCoreErrorCode } from '../../error';
import type { CanonicalNode } from '../../resolve';
import { layoutNodeContent } from './content';
import { layoutNodeShape } from './shape';
import type { NodeCompileContext, PreparedNodeLayout } from './types';

/** 自定义形状反馈的最大重排次数 */
const MAX_ALLOCATION_REFLOW_ATTEMPTS = 32;

/** 求得正文与形状的最终尺寸 */
export const measureNodeBody = (
  canon: CanonicalNode,
  context: Pick<NodeCompileContext, 'measureText' | 'texLowering' | 'allocationWidthProposal' | 'irPath'>,
  prepared?: Pick<PreparedNodeLayout, 'content' | 'frame'>,
): Required<Pick<PreparedNodeLayout, 'content' | 'frame'>> => {
  const { measureText, texLowering, allocationWidthProposal, irPath = [] } = context;
  const {
    padding: { left: paddingLeft, right: paddingRight, top: paddingTop, bottom: paddingBottom },
    margin,
    minimumSize,
    width: fixedVisualWidth,
    rotate: rotateDeg,
  } = canon.layout;
  const explicitMaxTextWidth = canon.text?.maxTextWidth;
  const lineHeight = canon.text?.lineHeight ?? 0;
  const proposedAllocationWidth =
    allocationWidthProposal?.kind === LayoutAxisProposalKind.Exact
      ? allocationWidthProposal.value
      : allocationWidthProposal?.kind === LayoutAxisProposalKind.Range
        ? allocationWidthProposal.max
        : undefined;
  const minimumTextWidth =
    allocationWidthProposal?.kind === LayoutAxisProposalKind.Intrinsic &&
    allocationWidthProposal.mode === LayoutIntrinsicMode.Minimum;

  if (prepared?.frame !== undefined) {
    const content =
      prepared.content ??
      layoutNodeContent({
        canon,
        measureText,
        texLowering,
        lineHeight,
        maxTextWidth: prepared.frame.contentWidthBudget,
        minimumTextWidth,
      });
    return { content, frame: prepared.frame };
  }

  const minHalfW = minimumSize.width / 2;
  const minHalfH = minimumSize.height / 2;

  const allocationWidthOf = (halfWidth: number, halfHeight: number): number => {
    const outerWidth = 2 * Math.max(halfWidth, minHalfW) + margin.left + margin.right;
    const outerHeight = 2 * Math.max(halfHeight, minHalfH) + margin.top + margin.bottom;
    const rotateRad = rotateDeg * DEG_TO_RAD;

    return Math.abs(outerWidth * Math.cos(rotateRad)) + Math.abs(outerHeight * Math.sin(rotateRad));
  };

  /** 前向求值一个正文 budget 对应的真实 content、shape 与 allocation width */
  const evaluateContentCandidate = (
    textWidthBudget: number | undefined,
    observeLineWidth?: (width: number) => void,
  ) => {
    const contentLayout =
      prepared?.content ??
      layoutNodeContent({
        canon,
        measureText,
        texLowering,
        lineHeight,
        maxTextWidth: textWidthBudget,
        observeLineWidth,
        minimumTextWidth,
      });
    const circumscribed = layoutNodeShape(
      canon.shape,
      (contentLayout.textWidth + paddingLeft + paddingRight) / 2,
      (contentLayout.textHeight + paddingTop + paddingBottom) / 2,
    );

    return {
      contentLayout,
      circumscribed,
      allocationWidth: allocationWidthOf(circumscribed.halfWidth, circumscribed.halfHeight),
      visualWidth: 2 * circumscribed.halfWidth,
    };
  };

  // 自定义形状反馈有界，避免无法满足的预算导致无限重排
  const selectCandidate = () => {
    let selectedCandidate = evaluateContentCandidate(explicitMaxTextWidth);
    if (prepared?.content !== undefined) return selectedCandidate;
    const widthConstraint = fixedVisualWidth ?? proposedAllocationWidth;
    const candidateWidth = (candidate: { allocationWidth: number; visualWidth: number }): number =>
      fixedVisualWidth === undefined ? candidate.allocationWidth : candidate.visualWidth;
    const widthTolerance =
      fixedVisualWidth === undefined && widthConstraint !== undefined
        ? Math.max(1, Math.abs(widthConstraint)) * 16 * Number.EPSILON
        : 0;
    if (
      widthConstraint === undefined ||
      candidateWidth(selectedCandidate) <= widthConstraint + widthTolerance ||
      canon.text === undefined
    )
      return selectedCandidate;
    if (canon.text.textOverflow) {
      // 外框必然容纳带 padding（及容器分配下的 margin）的正文；先验证最宽候选，矩形可直接精确命中。
      const cos = Math.abs(Math.cos(rotateDeg * DEG_TO_RAD));
      const hostBudget =
        fixedVisualWidth !== undefined
          ? Math.max(0, fixedVisualWidth - paddingLeft - paddingRight)
          : cos > 1e-12
            ? Math.max(0, widthConstraint / cos - margin.left - margin.right - paddingLeft - paddingRight)
            : selectedCandidate.contentLayout.textWidth;
      const upper = Math.min(explicitMaxTextWidth ?? Infinity, hostBudget);
      const breakpoints = new Set<number>();
      const recordBreakpoint = (width: number) => {
        if (width > 0 && width < upper) breakpoints.add(width);
      };
      const observe = canon.text.textWrap === 'nowrap' ? undefined : recordBreakpoint;
      let smallest = selectedCandidate;
      const track = (candidate: typeof selectedCandidate) => {
        if (candidateWidth(candidate) < candidateWidth(smallest)) smallest = candidate;
        return candidate;
      };
      const atUpper = track(upper === explicitMaxTextWidth ? selectedCandidate : evaluateContentCandidate(upper));
      if (upper === 0 || candidateWidth(atUpper) <= widthConstraint) return atUpper;
      // 排版行数改变会改变外接高度；沿候选行宽探测，不能把零宽失败当作无解。
      let previous = upper;
      let previousHeight = atUpper.contentLayout.textHeight;
      const heightJumpIntervals: Array<[number, number]> = [];
      let best: typeof atUpper | undefined;
      for (let i = 1; i <= MAX_ALLOCATION_REFLOW_ATTEMPTS; i++) {
        const width = upper * (1 - i / MAX_ALLOCATION_REFLOW_ATTEMPTS);
        const candidate = track(evaluateContentCandidate(width, observe));
        if (candidateWidth(candidate) <= widthConstraint) {
          best = candidate;
          let lower = width;
          for (let refine = 0; refine < MAX_ALLOCATION_REFLOW_ATTEMPTS; refine++) {
            const mid = (lower + previous) / 2;
            if (mid === lower || mid === previous) break;
            const next = evaluateContentCandidate(mid);
            if (candidateWidth(next) <= widthConstraint) {
              lower = mid;
              best = next;
            } else previous = mid;
          }
          return best;
        }
        if (candidate.contentLayout.textHeight !== previousHeight) heightJumpIntervals.push([width, previous]);
        previous = width;
        previousHeight = candidate.contentLayout.textHeight;
      }
      // 黑盒外接形状可能仅在排版断点处可行；优先在高度跳变区间内按有界次数补查。
      if (breakpoints.size > 0) {
        const prioritized: Array<number> = [];
        const fallback: Array<number> = [];
        for (const width of [...breakpoints].sort((a, b) => b - a)) {
          if (heightJumpIntervals.some(([low, high]) => width > low && width < high)) prioritized.push(width);
          else fallback.push(width);
        }
        const candidates =
          prioritized.length >= MAX_ALLOCATION_REFLOW_ATTEMPTS
            ? prioritized.slice(0, MAX_ALLOCATION_REFLOW_ATTEMPTS)
            : [...prioritized, ...fallback].slice(0, MAX_ALLOCATION_REFLOW_ATTEMPTS);
        for (const width of candidates) {
          const candidate = track(evaluateContentCandidate(width));
          if (candidateWidth(candidate) <= widthConstraint) return candidate;
        }
      }
      return smallest;
    }
    let currentCandidate = selectedCandidate;
    let textWidthBudget = explicitMaxTextWidth ?? currentCandidate.contentLayout.textWidth;

    for (let attempt = 0; attempt < MAX_ALLOCATION_REFLOW_ATTEMPTS; attempt += 1) {
      if (textWidthBudget === 0) break;
      const ratio = widthConstraint / candidateWidth(currentCandidate);
      const decrement = Math.max(Number.EPSILON, Math.abs(textWidthBudget) * Number.EPSILON);
      const nextBudget = Math.max(
        0,
        Math.min(textWidthBudget - decrement, currentCandidate.contentLayout.textWidth * ratio),
      );
      if (!(nextBudget < textWidthBudget)) break;
      textWidthBudget = nextBudget;
      currentCandidate = evaluateContentCandidate(textWidthBudget);
      if (candidateWidth(currentCandidate) < candidateWidth(selectedCandidate)) selectedCandidate = currentCandidate;
      if (candidateWidth(currentCandidate) <= widthConstraint) {
        selectedCandidate = currentCandidate;
        break;
      }
    }
    return selectedCandidate;
  };
  const selectedCandidate = selectCandidate();

  if (fixedVisualWidth !== undefined && selectedCandidate.visualWidth > fixedVisualWidth) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.Compile,
      `${formatPropertyPath(irPath)}.layout.width cannot contain the Node content, padding, and shape geometry`,
    );
  }

  const { contentLayout, circumscribed } = selectedCandidate;

  const boundsHalfW =
    fixedVisualWidth === undefined ? Math.max(circumscribed.halfWidth, minHalfW) : fixedVisualWidth / 2;
  const boundsHalfH = Math.max(circumscribed.halfHeight, minHalfH);

  return {
    content: contentLayout,
    frame: {
      contentWidthBudget: contentLayout.widthBudget,
      size: { width: 2 * boundsHalfW, height: 2 * boundsHalfH },
      offset: circumscribed.offset,
    },
  };
};
