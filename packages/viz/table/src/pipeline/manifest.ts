import type { ThemeMode, ThemeName } from '@retikz/core';
import type { output as ZodOutput } from 'zod';

import type {
  PresentedTableModel,
  SemanticTableModel,
  TableCellAppearanceTracePath,
  TableLayoutManifestSchema,
  TableLegendDescriptor,
} from '../contract';
import { RetikzTableError } from '../error';
import type { TableBorderEdge, CompiledTableLayout } from './layout';
import type { TableCellPlanResolution, TableDefaultsResolution, TableEncodingResolution } from './rule';

/** 构造布局清单时所需的样式、计划与视觉编码溯源上下文 */
type TableManifestBuildContext = Readonly<{
  /** 当前生效的 Core 主题名称 */
  name?: ThemeName;
  /** 当前生效的 Core 明暗主题模式 */
  themeMode: ThemeMode;
  /** 同次编译解析出的表格默认样式结果 */
  defaultTable: TableDefaultsResolution;
  /** 同次编译产出的呈现阶段模型 */
  presented: PresentedTableModel;
  /** 可选的同次编译单元格计划列表 */
  plans?: ReadonlyArray<TableCellPlanResolution>;
  /** 同次编译产出的视觉编码摘要列表 */
  encodings?: ReadonlyArray<TableEncodingResolution>;
  /** 同次视觉比例尺解析产出的图例描述列表 */
  legendDescriptors: ReadonlyArray<TableLegendDescriptor>;
}>;

const alignmentError = (detail: string): never => {
  throw new RetikzTableError(`table: internal cell alignment: ${detail}`);
};

/**
 * 根据规范语义模型、布局几何、可见边框与溯源上下文构造表格布局清单
 *
 * @param tableId 可选的公开表格标识
 * @param model 规范语义表格模型
 * @param layout 已求解的表格轨道与单元格几何
 * @param borderEdges 已合并的可见边框线段列表
 * @param manifestContext 样式、呈现、规则与视觉编码的溯源上下文
 * @returns 符合 `TableLayoutManifestSchema` 结构的清单对象
 * @throws {RetikzTableError} 当布局几何、呈现结果或单元格计划与语义模型无法逐项对齐时抛出
 */
export const buildTableLayoutManifest = (
  tableId: string | undefined,
  model: SemanticTableModel,
  layout: CompiledTableLayout,
  borderEdges: ReadonlyArray<TableBorderEdge>,
  manifestContext: TableManifestBuildContext,
): ZodOutput<typeof TableLayoutManifestSchema> =>
  ({
    ...(tableId === undefined ? {} : { tableId }),
    allocationBounds: { ...layout.allocationBounds },
    visualOverflowBounds: { ...layout.visualOverflowBounds },
    rows: layout.rows.map(track => ({ ...track })),
    columns: layout.columns.map(track => ({ ...track })),
    cells: model.cells.map((cell, index) => {
      const geometry = layout.cells.at(index);
      if (geometry === undefined || geometry.cellId !== cell.id) {
        return alignmentError(`manifest Cell ${index} differs`);
      }

      const presented = manifestContext.presented.cells.at(index);
      if (presented === undefined || presented.cellId !== cell.id) {
        return alignmentError(`manifest presented Cell ${index} differs`);
      }

      const plan = manifestContext.plans?.at(index);
      if (plan !== undefined && plan.cellId !== cell.id) {
        return alignmentError(`manifest plan Cell ${index} differs`);
      }

      const trace = plan?.trace.appearance ?? {};

      return {
        ...(cell.id === undefined ? {} : { cellId: cell.id }),
        ...(cell.rowId === undefined ? {} : { rowId: cell.rowId }),
        ...(cell.columnId === undefined ? {} : { columnId: cell.columnId }),
        rowIndex: cell.rowIndex,
        columnIndex: cell.columnIndex,
        span: { ...cell.span },
        box: { ...geometry.box },
        contentBox: { ...geometry.contentBox },
        sourceAllocationBounds: { ...geometry.sourceAllocationBounds },
        sourceVisualOverflowBounds: { ...geometry.sourceVisualOverflowBounds },
        contentAllocationBounds: { ...geometry.contentAllocationBounds },
        visualOverflowBounds: { ...geometry.visualOverflowBounds },
        location: cell.location,
        roles: [...cell.roles],
        ...(cell.source === undefined ? {} : { source: { ...cell.source } }),
        ...(presented.kind === 'value'
          ? { formatterName: presented.formatterName, presentationName: presented.presentationName }
          : {}),
        matchedRuleIndices: [...(plan?.trace.matchedRuleIndices ?? [])],
        encodingIds: [...(plan?.kind === 'value' ? (plan.trace.encodingIds ?? []) : [])],
        appearance: structuredClone(presented.appearance),
        appearanceTrace: (Object.keys(trace) as Array<TableCellAppearanceTracePath>)
          .sort((left, right) => left.localeCompare(right))
          .flatMap(path => {
            const source = trace[path];
            return source === undefined ? [] : [{ path, source }];
          }),
      };
    }),
    borders: borderEdges.map(edge => ({
      edgeKey: edge.key,
      ...(tableId === undefined ? {} : { pathId: `${tableId}/border/${edge.key}` }),
      orientation: edge.orientation,
      start: { ...edge.start },
      end: { ...edge.end },
      style: edge.style,
      atoms: edge.atoms,
    })),
    style: {
      ...(manifestContext.name === undefined ? {} : { name: manifestContext.name }),
      themeMode: manifestContext.themeMode,
      defaults: structuredClone(manifestContext.defaultTable.defaults),
      layers: structuredClone(manifestContext.defaultTable.layers),
    },
    encodings: [...(manifestContext.encodings ?? [])],
    legendDescriptors: [...manifestContext.legendDescriptors],
  }) as ZodOutput<typeof TableLayoutManifestSchema>;
