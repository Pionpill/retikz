import { jsonStructuralEquals } from '@retikz/foundation';

import type { TableBorderLine } from '../../../contract/manifest';
import { RetikzTableError } from '../../../error';
import { deepFreeze } from '../../../shared';
import type { CompiledTableBorderAtom, TableBorderEdge, TableBorderVertex } from './types';

/** 判断线条样式是否为实线纯色，允许合并共线原子边段而不改变绘制结果 */
const isMergeableSolidStyle = (style: TableBorderLine): boolean =>
  typeof style.stroke === 'string' && style.stroke !== 'none' && style.dashPattern === undefined;

const vertexKey = (vertex: TableBorderVertex): string => `${vertex.x}:${vertex.y}`;

/** 判断运行时输入是否为边框图支持的拓扑模式 */
const isTableBorderMode = (value: unknown): value is 'collapse' | 'separate' =>
  value === 'collapse' || value === 'separate';

const sideRank = { top: 0, right: 1, bottom: 2, left: 3 } as const;

/** 按方向、边界下标或独立模式单元格边顺序确定可见原子边段的绘制顺序 */
const compareVisibleAtoms = (left: CompiledTableBorderAtom, right: CompiledTableBorderAtom): number => {
  if (left.orientation !== right.orientation && left.key.startsWith('c:') && right.key.startsWith('c:')) {
    return left.orientation === 'horizontal' ? -1 : 1;
  }

  const leftParts = left.key.split(':');
  const rightParts = right.key.split(':');
  if (leftParts[0] === 'c' && rightParts[0] === 'c') {
    const boundary = Number(leftParts[2]) - Number(rightParts[2]);
    return boundary === 0 ? Number(leftParts[3]) - Number(rightParts[3]) : boundary;
  }

  if (leftParts[0] === 's' && rightParts[0] === 's') {
    const row = Number(leftParts[1]) - Number(rightParts[1]);
    if (row !== 0) return row;

    const column = Number(leftParts[2]) - Number(rightParts[2]);
    if (column !== 0) return column;

    return sideRank[leftParts[3] as keyof typeof sideRank] - sideRank[rightParts[3] as keyof typeof sideRank];
  }

  if (left.orientation !== right.orientation) return left.orientation === 'horizontal' ? -1 : 1;

  return left.key.localeCompare(right.key);
};

/** 将单个可见原子边段包装为未合并的边框线段 */
const edgeOf = (atom: CompiledTableBorderAtom): TableBorderEdge => {
  if (atom.winner.kind !== 'line') {
    throw new RetikzTableError(`table: visible Border Graph atom "${atom.key}" must have a line winner`);
  }

  const contributors = structuredClone(atom.contributors);
  const winner = contributors.find(contribution => contribution.key === atom.winner.key);
  if (winner?.kind !== 'line') {
    throw new RetikzTableError(`table: visible Border Graph atom "${atom.key}" winner must match its contributors`);
  }

  return {
    key: `m:${atom.orientation}:${atom.key}:${atom.key}`,
    orientation: atom.orientation,
    start: { ...atom.start },
    end: { ...atom.end },
    style: winner.line,
    atoms: [{ key: atom.key, winner, contributors }],
  };
};

/**
 * 将已解析的可见原子边段按拓扑模式确定性合并为供下沉使用的边框线段列表
 *
 * @param atoms 已完成冲突解析的原子边段列表
 * @param mode 边框拓扑模式；`separate` 保留逐边独立线段，`collapse` 合并无垂直交点的共线实线
 * @returns 按稳定绘制顺序排列并递归冻结的可见边框线段列表
 * @throws {RetikzTableError} 当拓扑模式非法或可见原子边段缺少合法线条胜出项时抛出
 */
export const mergeTableBorderAtoms = (
  atoms: ReadonlyArray<CompiledTableBorderAtom>,
  mode: 'collapse' | 'separate',
): ReadonlyArray<TableBorderEdge> => {
  if (!isTableBorderMode(mode)) {
    throw new RetikzTableError('table: Border Graph mode must be collapse or separate');
  }

  const visible = atoms.filter(atom => atom.visible).sort(compareVisibleAtoms);
  if (mode === 'separate') return deepFreeze(visible.map(edgeOf));

  const perpendicularVertices = new Map<'horizontal' | 'vertical', Set<string>>([
    ['horizontal', new Set<string>()],
    ['vertical', new Set<string>()],
  ]);
  visible.forEach(atom => {
    perpendicularVertices.get(atom.orientation)?.add(vertexKey(atom.start));
    perpendicularVertices.get(atom.orientation)?.add(vertexKey(atom.end));
  });

  const edges: Array<TableBorderEdge> = [];
  visible.forEach(atom => {
    const next = edgeOf(atom);

    const previous = edges.at(-1);
    if (previous === undefined) {
      edges.push(next);
      return;
    }

    const opposite = atom.orientation === 'horizontal' ? 'vertical' : 'horizontal';
    const canMerge =
      previous.orientation === next.orientation &&
      previous.end.x === next.start.x &&
      previous.end.y === next.start.y &&
      isMergeableSolidStyle(previous.style) &&
      isMergeableSolidStyle(next.style) &&
      jsonStructuralEquals(previous.style, next.style) &&
      !perpendicularVertices.get(opposite)?.has(vertexKey(previous.end));
    if (!canMerge) {
      edges.push(next);
      return;
    }

    const atomsInEdge = [...previous.atoms, ...next.atoms];
    edges[edges.length - 1] = {
      ...previous,
      key: `m:${previous.orientation}:${atomsInEdge[0].key}:${atomsInEdge.at(-1)?.key ?? atomsInEdge[0].key}`,
      end: { ...next.end },
      atoms: atomsInEdge,
    };
  });

  return deepFreeze(edges);
};
