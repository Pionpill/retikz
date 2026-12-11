import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../../errors';

/** 参与单作用域层级分配的元素标识与可选显式层号 */
type LayeredRankElement = Readonly<{
  /** 元素在当前作用域中的唯一标识 */
  id: string;
  /** 显式指定的层级编号；省略时由拓扑约束自动推导 */
  rank?: number;
}>;

/** 用于分层排序的有向拓扑边约束 */
export type LayeredRankEdge = Readonly<{
  /** 前驱元素标识 */
  source: string;
  /** 后继元素标识 */
  target: string;
}>;

/** 使用 Tarjan 算法识别强连通分量，使环内边不触发层级推进 */
const calculateStrongComponentIds = (
  elements: ReadonlyArray<LayeredRankElement>,
  edges: ReadonlyArray<LayeredRankEdge>,
): ReadonlyMap<string, number> => {
  const adjacency = new Map<string, Array<string>>();

  for (const element of elements) adjacency.set(element.id, []);

  for (const edge of edges) adjacency.get(edge.source)?.push(edge.target);

  let nextIndex = 0;
  const indices = new Map<string, number>();
  const lowLinks = new Map<string, number>();
  const stack: Array<string> = [];
  const onStack = new Set<string>();
  const components = new Map<string, number>();
  let componentIndex = 0;

  const visit = (id: string): void => {
    indices.set(id, nextIndex);
    lowLinks.set(id, nextIndex);
    nextIndex += 1;
    stack.push(id);
    onStack.add(id);

    for (const target of adjacency.get(id) ?? []) {
      if (!indices.has(target)) {
        visit(target);
        lowLinks.set(id, Math.min(lowLinks.get(id) ?? 0, lowLinks.get(target) ?? 0));
      } else if (onStack.has(target)) {
        lowLinks.set(id, Math.min(lowLinks.get(id) ?? 0, indices.get(target) ?? 0));
      }
    }

    if (lowLinks.get(id) !== indices.get(id)) return;

    while (stack.length > 0) {
      const member = stack.pop();
      if (member === undefined) break;
      onStack.delete(member);
      components.set(member, componentIndex);
      if (member === id) break;
    }

    componentIndex += 1;
  };

  for (const element of elements) {
    if (!indices.has(element.id)) visit(element.id);
  }

  return components;
};

/**
 * 基于强连通分量缩点与显式 `rank` 约束，计算作用域内每个元素的最小满足层级
 *
 * @param elements 当前作用域直接子项列表
 * @param edges 作用域内的有向拓扑边列表
 * @returns 按元素 `id` 索引的最终层级映射
 * @throws {RetikzDiagramError} 有向边要求的目标层级超过其显式 `rank` 约束时抛出 `DIAGRAM_FLOW_CONSTRAINT_UNSATISFIABLE`
 */
export const resolveLayeredRanks = (
  elements: ReadonlyArray<LayeredRankElement>,
  edges: ReadonlyArray<LayeredRankEdge>,
): ReadonlyMap<string, number> => {
  const components = calculateStrongComponentIds(elements, edges);
  const normalEdges = edges.filter(edge => components.get(edge.source) !== components.get(edge.target));
  const explicit = new Map(
    elements.flatMap(element => (element.rank === undefined ? [] : [[element.id, element.rank]])),
  );
  const ranks = new Map(elements.map(element => [element.id, element.rank ?? 0]));

  let remainingIterations = elements.length;

  while (remainingIterations > 0) {
    remainingIterations -= 1;
    let changed = false;

    for (const edge of normalEdges) {
      const required = (ranks.get(edge.source) ?? 0) + 1;
      const targetRank = ranks.get(edge.target) ?? 0;
      if (explicit.has(edge.target) && required > targetRank) {
        throw new RetikzDiagramError({
          code: RetikzDiagramErrorCode.FlowConstraintUnsatisfiable,
          message: `Flow rank constraint '${edge.source}' -> '${edge.target}' is unsatisfiable.`,
          details: { relatedIds: [edge.source, edge.target] },
        });
      }

      if (!explicit.has(edge.target) && required > targetRank) {
        ranks.set(edge.target, required);
        changed = true;
      }
    }

    if (!changed) break;
  }

  return ranks;
};
