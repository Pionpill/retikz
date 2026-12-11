import type { Side } from '@retikz/core';
import type { Position } from '@retikz/math';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type {
  FlowEndpointOrigin,
  FlowLayoutEndpoint,
  FlowLayoutExecutionContext,
  InputFlowLayoutComputation,
  FlowLayoutElementOutput,
} from '../../contract';
import type { FlowEndpointTarget } from '../../schemas';

/** 单条关系两端完成侧边分配与分离后的最终端点目标 */
export type FlowRelationEndpoints = Readonly<{
  /** 已分配的起点目标 */
  source: FlowEndpointTarget;
  /** 已分配的终点目标 */
  target: FlowEndpointTarget;
}>;

/**
 * 在浮点容差范围内判断两个端点坐标是否重合
 *
 * @param a 第一个端点坐标
 * @param b 第二个端点坐标
 * @returns 两坐标在容差内重合时返回 `true`
 */
export const coincidentFlowEndpoints = (a: Readonly<Position>, b: Readonly<Position>): boolean =>
  a.every(
    (value, axis) => Math.abs(value - b[axis]) <= Number.EPSILON * 64 * Math.max(1, Math.abs(value), Math.abs(b[axis])),
  );

/**
 * 解析单个关系端点在 Flow 根坐标系中的参考坐标；指定 `anchor` 时查询真实 Core 边界，否则返回元素中心
 *
 * @param target 关系端点目标
 * @param elements 全部元素的根坐标系布局矩形
 * @param context 布局执行上下文（当 `target.anchor` 存在时必需）
 * @param origin 可选的来源关系索引与端点侧
 * @returns 端点在 Flow 根坐标系中的坐标
 * @throws {RetikzDiagramError} 缺少执行上下文或目标元素无布局矩形时抛出 `DIAGRAM_FLOW_LAYOUT_OUTPUT_INVALID`
 */
export const resolveFlowEndpointPosition = (
  target: FlowEndpointTarget,
  elements: ReadonlyArray<FlowLayoutElementOutput>,
  context?: FlowLayoutExecutionContext,
  origin?: FlowEndpointOrigin,
): Readonly<Position> => {
  if (target.anchor !== undefined) {
    if (context === undefined)
      throw new RetikzDiagramError({
        code: RetikzDiagramErrorCode.FlowLayoutOutputInvalid,
        message: 'Endpoint query context is required.',
        details: { relatedIds: [target.id] },
      });

    return context.resolveEndpoint({ target, elements, ...(origin === undefined ? {} : { origin }) });
  }

  const bounds = elements.find(element => element.id === target.id)?.bounds;
  if (bounds === undefined)
    throw new RetikzDiagramError({
      code: RetikzDiagramErrorCode.FlowLayoutOutputInvalid,
      message: 'Endpoint has no layout bounds.',
      details: { relatedIds: [target.id] },
    });

  return [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2];
};

type EndpointRecord = {
  input: FlowLayoutEndpoint;
  relationIndex: number;
  end: 'source' | 'target';
  side: Side;
  order: number;
  output: FlowEndpointTarget;
};

/** 抛出可定位至对应关系端点的约束不可满足错误 */
const allocationFailure = (record: EndpointRecord, reason: string): never => {
  throw new RetikzDiagramError({
    code: RetikzDiagramErrorCode.FlowConstraintUnsatisfiable,
    message: `Flow endpoint '${record.input.id}' cannot satisfy separation: ${reason}.`,
    details: { path: ['relations', record.relationIndex, record.end], relatedIds: [record.input.id], reason },
  });
};

/**
 * 按元素与侧边汇总关系端点约束，保留固定 `anchor` 并在各侧为请求分离的端点分配均分槽位
 *
 * @param input 布局计算输入
 * @param elements 全部元素的最终根坐标系布局矩形
 * @param context 可选的布局执行上下文，用于核验固定锚点与同侧落点是否重合
 * @returns 与输入关系顺序一致的起止端点分配结果列表
 * @throws {RetikzDiagramError} 固定锚点冲突或同侧无可用分离槽位时抛出 `DIAGRAM_FLOW_CONSTRAINT_UNSATISFIABLE`
 */
export const allocateFlowEndpoints = (
  input: InputFlowLayoutComputation,
  elements: ReadonlyArray<FlowLayoutElementOutput>,
  context?: FlowLayoutExecutionContext,
): ReadonlyArray<FlowRelationEndpoints> => {
  const active = new Set(
    input.relations
      .flatMap(relation => [relation.source, relation.target])
      .filter(
        endpoint => endpoint.side !== undefined || endpoint.anchor !== undefined || endpoint.overlap === 'separate',
      )
      .map(endpoint => endpoint.id),
  );
  const records: Array<EndpointRecord> = [];

  for (const [relationIndex, relation] of input.relations.entries()) {
    for (const end of ['source', 'target'] as const) {
      const endpoint = relation[end];
      const other = relation[end === 'source' ? 'target' : 'source'];
      const bounds = elements.find(element => element.id === endpoint.id)!.bounds;
      const opposite = resolveFlowEndpointPosition({ id: other.id }, elements);
      const dx = (opposite[0] - bounds.x - bounds.width / 2) / (bounds.width || 1);
      const dy = (opposite[1] - bounds.y - bounds.height / 2) / (bounds.height || 1);
      const side =
        endpoint.side ?? (Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'top' : 'bottom');
      records.push({
        input: endpoint,
        relationIndex,
        end,
        side,
        order: opposite[side === 'left' || side === 'right' ? 1 : 0],
        output: { id: endpoint.id, ...(endpoint.anchor === undefined ? {} : { anchor: endpoint.anchor }) },
      });
    }
  }

  for (const id of active) {
    const nodeRecords = records.filter(record => record.input.id === id);
    const placed = nodeRecords.filter(record => record.input.anchor !== undefined);
    const position = (record: EndpointRecord) =>
      resolveFlowEndpointPosition(record.output, elements, context, {
        relationIndex: record.relationIndex,
        end: record.end,
      });
    const conflict = (record: EndpointRecord, others: ReadonlyArray<EndpointRecord>) =>
      others.some(
        other =>
          (record.input.overlap === 'separate' || other.input.overlap === 'separate') &&
          coincidentFlowEndpoints(position(record), position(other)),
      );
    placed.forEach((record, index) => {
      if (conflict(record, placed.slice(0, index))) allocationFailure(record, 'fixed-endpoint-conflict');
    });

    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      const automatic = nodeRecords.filter(record => record.input.anchor === undefined && record.side === side);
      const shared = automatic.filter(record => record.input.overlap === 'allow');
      const slots = automatic.filter(record => record.input.overlap === 'separate').map(record => [record]);
      if (shared.length) slots.push(shared);
      const order = (slot: ReadonlyArray<EndpointRecord>) =>
        slot.reduce((sum, record) => sum + record.order, 0) / slot.length;
      slots.sort(
        (a, b) =>
          order(a) - order(b) ||
          a[0].relationIndex - b[0].relationIndex ||
          (a[0].end === b[0].end ? 0 : a[0].end === 'source' ? -1 : 1),
      );

      for (const [index, slot] of slots.entries()) {
        const fraction = (index + 1) / (slots.length + 1);
        const assign = (value: number) =>
          slot.forEach(record => {
            record.output = { id, anchor: { side, fraction: value } };
          });
        assign(fraction);
        if (slot.some(record => conflict(record, placed))) {
          const occupied = placed.flatMap(record => {
            const anchor = record.output.anchor;
            return typeof anchor === 'object' && anchor.side === side ? [anchor.fraction] : [];
          });
          const cuts = [...new Set([0, 1, fraction, ...occupied])].sort((a, b) => a - b);
          const candidates = cuts
            .slice(1)
            .map((value, cutIndex) => (value + cuts[cutIndex]) / 2)
            .sort((a, b) => Math.abs(a - fraction) - Math.abs(b - fraction) || a - b);
          let matched = false;

          for (const candidate of candidates) {
            assign(candidate);
            if (slot.every(record => !conflict(record, placed))) {
              matched = true;
              break;
            }
          }

          if (!matched) allocationFailure(slot[0], 'endpoint-search-exhausted');
        }

        placed.push(...slot);
      }
    }
  }

  return input.relations.map((_, index) => ({
    source: records[index * 2].output,
    target: records[index * 2 + 1].output,
  }));
};
