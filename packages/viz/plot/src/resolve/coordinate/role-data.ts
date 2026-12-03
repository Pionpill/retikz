import type { ExternalRow, FieldMeasurementType, IRDataFieldDefinition } from '@retikz/data';
import { BuiltinCategoryOrderMode, resolveFieldPath } from '@retikz/data';

import type { DimensionRole, TickSet } from '../../contract';
import { markPositionInputs, positionField, positionValue } from '../../contract';
import { RetikzPlotError } from '../../error';
import {
  buildProportionalIntervals,
  requireIntervalWeightField,
  requireIntervalEndpoint,
  pathBaselineField,
  proportionalIntervalDomainValues,
  resolveIntervalBound,
} from '../../providers';
import type { IRPlot, IRPlotIntervalMark, IRPlotMark, IRPlotPositionInput } from '../../schemas';
import { BuiltinPlotMark, IntervalBoundKind, PathClosureKind } from '../../schemas';
import { isSingleMark } from '../mark';
import type { CoordinateResolveContext, MarkDataView } from './types';

/** interval mark 在某 role 是否需把 baseline 0 纳入连续域（span / extent 值轴含 0；band / full 不需） */
const intervalContributesBaseline = (mark: IRPlotIntervalMark, axis: 'primary' | 'secondary'): boolean => {
  const bound = resolveIntervalBound(mark, axis === 'primary' ? 'x' : 'y');
  return (
    bound.kind === IntervalBoundKind.Span ||
    bound.kind === IntervalBoundKind.Extent ||
    bound.kind === IntervalBoundKind.Proportional
  );
};

export const intervalBoundConsumesRoleChannel = (mark: IRPlotIntervalMark, role: DimensionRole): boolean => {
  const bound = resolveIntervalBound(mark, role);
  return bound.kind === IntervalBoundKind.Band || bound.kind === IntervalBoundKind.Span;
};

const intervalProportionalAxisTicks = (
  mark: IRPlotIntervalMark,
  role: DimensionRole,
  rows: Array<ExternalRow>,
): TickSet | undefined => {
  const bound = resolveIntervalBound(mark, role);
  if (bound.kind !== IntervalBoundKind.Proportional) return undefined;

  const channel = (mark.encodings?.position as Partial<Record<string, IRPlotPositionInput>> | undefined)?.[role];
  if (channel === undefined) return undefined;

  const intervals = buildProportionalIntervals(requireIntervalWeightField(mark, role), rows);
  const values: TickSet['values'] = [];
  const labels: TickSet['labels'] = [];

  for (const row of rows) {
    const interval = intervals.get(row);
    if (interval === undefined) continue;

    const center = (interval[0] + interval[1]) / 2;
    if (!Number.isFinite(center)) continue;

    values.push(center);
    const label = positionValue(channel, row);
    labels.push(label === null || label === undefined ? '' : String(label));
  }

  return values.length > 0 ? { values, labels } : undefined;
};

/** 读取内置图元的单点位置编码 */
const markEncoding = (mark: IRPlotMark): Record<string, IRPlotPositionInput | undefined> | undefined =>
  mark.encodings?.position;

/** 从当前角色的数据视图读取域、刻度与字段顺序；不依赖几何布局轮次 */
export const createRoleDataAccess = (
  node: IRPlot,
  rows: Array<ExternalRow>,
  markRegistry: CoordinateResolveContext['markRegistry'],
  markDataViewsForRole: (role: DimensionRole) => Array<MarkDataView>,
) => {
  // 收集某角色（位置 scale 名 + 通道角色）下所有 mark 的通道原始值（不预过滤）：
  //   连续 scale 内部过滤为有限数求 extent、分类 scale 按数据序去重推断 domain。
  // role 决定从哪个通道取值：cartesian 用 x/y；polar 用 angle??x / radius??y（mark 不写死笛卡尔）。
  const collectValues = (
    role: DimensionRole,
    axis: 'primary' | 'secondary' | undefined,
    includeBaseline: boolean,
  ): Array<unknown> => {
    const out: Array<unknown> = [];
    const sourceViews = markDataViewsForRole(role);

    for (const { mark, dataView } of sourceViews) {
      if (mark.contributeToDomain === false) continue;
      const inputs: Array<ExternalRow | undefined> = isSingleMark(mark, { registry: markRegistry })
        ? [undefined]
        : dataView.rows;
      if (mark.type === BuiltinPlotMark.Interval) {
        const bound = resolveIntervalBound(mark, role);
        if (bound.kind === IntervalBoundKind.Full) continue;
        if (bound.kind === IntervalBoundKind.Proportional) {
          out.push(...proportionalIntervalDomainValues(requireIntervalWeightField(mark, role), dataView.rows));
          continue;
        }
        if (bound.kind === IntervalBoundKind.Extent) {
          for (const row of inputs)
            for (const endpoint of ['from', 'to'] as const)
              out.push(positionValue(requireIntervalEndpoint(mark, role, endpoint), row));
          continue;
        }
      }
      for (const position of markPositionInputs(mark))
        for (const row of inputs) out.push(positionValue(position[role], row));
    }

    // 值轴从 baseline 起：interval span / extent 按实际 role 纳入 0；path closure 仍由调用方显式请求。
    if (
      axis !== undefined &&
      node.marks.some(
        mark =>
          mark.contributeToDomain !== false &&
          mark.type === BuiltinPlotMark.Interval &&
          intervalContributesBaseline(mark, axis),
      )
    )
      out.push(0);

    if (includeBaseline) {
      for (const mark of node.marks) {
        if (mark.contributeToDomain !== false && mark.type === BuiltinPlotMark.Path) {
          if (mark.properties?.closure?.kind === PathClosureKind.Baseline) {
            out.push(mark.properties.closure.baseline ?? 0);
          } else if (mark.properties?.closure?.kind === PathClosureKind.Stack) {
            const markRows = sourceViews.find(view => view.mark === mark)?.dataView.rows ?? rows;
            for (const row of markRows) out.push(resolveFieldPath(row, pathBaselineField(mark)));
          }
        }
      }
    }

    return out;
  };

  const collectAxisTicks = (role: DimensionRole): TickSet | undefined => {
    const hasRegularRoleTicks = node.marks.some(mark => {
      const channel = markEncoding(mark)?.[role];
      if (channel === undefined) return false;
      return !(mark.type === BuiltinPlotMark.Interval && !intervalBoundConsumesRoleChannel(mark, role));
    });
    if (hasRegularRoleTicks) return undefined;

    const values: TickSet['values'] = [];
    const labels: TickSet['labels'] = [];

    for (const { mark, dataView } of markDataViewsForRole(role)) {
      const markRows = dataView.rows;
      if (mark.type !== BuiltinPlotMark.Interval) continue;

      const ticks = intervalProportionalAxisTicks(mark, role, markRows);
      if (ticks === undefined) continue;

      values.push(...ticks.values);
      labels.push(...ticks.labels);
    }

    return values.length > 0 ? { values, labels } : undefined;
  };

  // 某角色（跨所有 mark）绑定字段的全部类型——多 mark 共用一角色时须校验 / 派生全部，不能只看首个
  const roleFieldTypes = (role: DimensionRole): Array<FieldMeasurementType> => {
    const types: Array<FieldMeasurementType> = [];

    for (const { mark, dataView } of markDataViewsForRole(role)) {
      if (mark.contributeToDomain === false) continue;
      for (const position of markPositionInputs(mark)) {
        const input = position[role];
        const field = positionField(input);
        if (field !== undefined) {
          const type = dataView.model.find(definition => definition.name === field)?.type;
          if (type !== undefined) types.push(type);
        } else {
          const value = positionValue(input);
          if (value !== undefined) types.push(typeof value === 'string' ? 'categorical' : 'continuous');
        }
      }
    }

    return types;
  };

  /**
   * 解析某 role 的有效 order 并检查绑定字段之间的顺序冲突
   * @description 收集该 role 各绑定字段的非默认 order（!=='appearance'）：
   *   ≥2 个不同非默认 order → throw；恰好 1 个 → 返回它；0 个 → undefined（保持现状出现序）
   */
  const resolveRoleOrder = (role: DimensionRole): NonNullable<IRDataFieldDefinition['order']> | undefined => {
    const found: Array<NonNullable<IRDataFieldDefinition['order']>> = [];

    for (const { mark, dataView } of markDataViewsForRole(role)) {
      if (mark.contributeToDomain === false) continue;
      for (const position of markPositionInputs(mark)) {
        const field = positionField(position[role]);
        if (field === undefined) continue;
        const order = dataView.model.find(definition => definition.name === field)?.order;
        if (order !== undefined && order !== BuiltinCategoryOrderMode.Appearance) found.push(order);
      }
    }

    if (found.length === 0) return undefined;

    const distinct = [...new Set(found.map(order => JSON.stringify(order)))];
    if (distinct.length > 1) {
      throw new RetikzPlotError(
        `plot: coordinate.${role} binds fields with conflicting orders; give the scale an explicit domain`,
      );
    }

    return found[0];
  };

  return { collectValues, collectAxisTicks, roleFieldTypes, resolveRoleOrder };
};
