import { DEFAULT_CANONICAL_THEME, naturalLayoutProposal } from '@retikz/core';
import type {
  CompositeBoundChild,
  CompositeCompileChild,
  CompositeCompileContext,
  CompositeReplay,
  LayoutProposal,
} from '@retikz/core';

type LayoutContext = CompositeCompileContext & { evaluation: { kind: 'layout' } };

export function leafSize(proposal: LayoutProposal, responsive: boolean) {
  const x = proposal.x;
  let width = 16;
  if (responsive && x.kind === 'exact') width = x.value;
  if (responsive && x.kind === 'intrinsic' && x.mode === 'minimum') width = 4;
  if (responsive && x.kind === 'range') width = Math.min(width, x.max ?? width);
  return { width, height: responsive ? 128 / width : 8 };
}

// 在计时外包装调用；重复仅指同一子项、同一求值种类与同一提案。
export function observeContext(
  context: CompositeCompileContext,
  counts: Record<string, number>,
): CompositeCompileContext {
  const seen = new Map<object, Set<string>>();
  function record(child: object, proposal: LayoutProposal, operation: string) {
    const key = JSON.stringify([operation, proposal]);
    const previous = seen.get(child) ?? new Set<string>();
    if (previous.has(key)) counts.repeat++;
    previous.add(key);
    seen.set(child, previous);
  }
  return {
    ...context,
    measureChild(child, proposal, axis) {
      counts.measure++;
      record(child, proposal, axis);
      return context.measureChild(child, proposal, axis);
    },
    layoutChild(child, proposal) {
      counts.layout++;
      record(child, proposal, 'layout');
      return context.layoutChild(child, proposal);
    },
    replay(result, options) {
      counts.replay++;
      return context.replay(result, options);
    },
  } satisfies CompositeCompileContext;
}

export const counters = () => ({ measure: 0, layout: 0, replay: 0, repeat: 0 });

// 受控宿主不执行 Core。私有品牌仅作本次 fixture 内的标识，不传给真实协调器。
export function containerContext(count: number, responsive: boolean): LayoutContext {
  const handles = Array.from({ length: count }, () => ({}) as CompositeBoundChild);
  const compileChild = {} as CompositeCompileChild;
  const replay = {} as CompositeReplay;
  const unsupported = (): never => {
    throw new Error('Unexpected host capability in layout benchmark');
  };
  const host = {
    runtimeInput: undefined,
    canPatch: false,
    theme: DEFAULT_CANONICAL_THEME,
    transferChild: unsupported,
    bindChild: unsupported,
    provideContext: unsupported,
    readContext: () => undefined,
    keyed: unsupported,
    withTheme: unsupported,
    withScope: unsupported,
    warn: unsupported,
    raise: unsupported,
    resolvePathTargets: unsupported,
    proposal: naturalLayoutProposal,
    evaluation: { kind: 'layout' } as const,
    selectSourceChild: path => handles[Number(path[1])],
    measureChild: (_child, proposal, axis) => {
      const size = leafSize(proposal, responsive);
      if (axis === 'x') return { kind: 'resolved', result: { axis, width: size.width } };
      if (axis === 'y') return { kind: 'resolved', result: { axis, height: size.height } };
      return { kind: 'resolved', result: { axis, ...size } };
    },
    layoutChild: (_child, proposal) => {
      const slotSize = leafSize(proposal, responsive);
      const bounds = { x: 0, y: 0, ...slotSize };
      return { kind: 'resolved', result: { slotSize, allocationBounds: bounds, visualBounds: bounds, replay } };
    },
    replay: () => compileChild,
    createScope: () => compileChild,
  } satisfies LayoutContext;
  return host;
}
