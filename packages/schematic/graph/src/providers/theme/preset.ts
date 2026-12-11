import type { CanonicalTheme } from '@retikz/core';
import { ThemeMode } from '@retikz/core';

import type { GraphThemeResolution } from '../../contract';
import { GraphStatus, GraphType } from '../../shared';

/**
 * 根据当前 Core Theme 生成内置的 Neutral Graph 默认样式与状态规则基线
 *
 * @param theme 当前生效的完整 Core Theme
 * @returns 包含 Entity、Relation、Group、Block 默认配置及语义状态规则的基线结果
 */
export const getDefaultGraphThemePreset = (theme: CanonicalTheme): GraphThemeResolution => {
  const foreground = theme.mode === ThemeMode.Light ? '#777777' : '#888888';
  return {
    defaults: {
      entity: {
        style: {
          color: foreground,
          textColor: 'contrast',
          fill: 0.12,
          stroke: 1,
          strokeWidth: 1,
          opacity: { fill: 1, stroke: 1, overall: 1 },
        },
      },
      relation: {
        style: { color: foreground, stroke: 'currentColor', strokeWidth: 1, opacity: { stroke: 1, overall: 1 } },
        labelFont: { size: 'sm' },
        labelOpacity: 1,
      },
      group: {
        background: { fill: 'lightgray', opacity: { fill: 0.04 } },
        border: { stroke: 'lightgray', strokeWidth: 1, dashPattern: [4, 3] },
        cornerRadius: 4,
      },
      block: {
        background: { fill: 'none' },
        border: { stroke: 'currentColor', strokeWidth: 1, opacity: { stroke: 0.2 } },
        cornerRadius: 8,
      },
    },
    rules: [
      {
        type: GraphType.Entity,
        selector: { status: GraphStatus.Error },
        style: { color: theme.colors.semantic.error },
      },
      {
        type: GraphType.Entity,
        selector: { status: GraphStatus.Success },
        style: { color: theme.colors.semantic.success },
      },
      {
        type: GraphType.Entity,
        selector: { status: GraphStatus.Warning },
        style: { color: theme.colors.semantic.warning },
      },
      {
        type: GraphType.Entity,
        selector: { status: GraphStatus.Disabled },
        style: { color: theme.colors.semantic.guide, dashPattern: [6, 4] },
      },
      {
        type: GraphType.Relation,
        selector: { status: GraphStatus.Error },
        style: { color: theme.colors.semantic.error },
        sourceMarker: { color: theme.colors.semantic.error },
        targetMarker: { color: theme.colors.semantic.error },
      },
      {
        type: GraphType.Relation,
        selector: { status: GraphStatus.Success },
        style: { color: theme.colors.semantic.success },
        sourceMarker: { color: theme.colors.semantic.success },
        targetMarker: { color: theme.colors.semantic.success },
      },
      {
        type: GraphType.Relation,
        selector: { status: GraphStatus.Warning },
        style: { color: theme.colors.semantic.warning },
        sourceMarker: { color: theme.colors.semantic.warning },
        targetMarker: { color: theme.colors.semantic.warning },
      },
      {
        type: GraphType.Relation,
        selector: { status: GraphStatus.Disabled },
        style: { color: theme.colors.semantic.guide },
        structure: { dashPattern: [6, 4] },
        sourceMarker: { color: theme.colors.semantic.guide },
        targetMarker: { color: theme.colors.semantic.guide },
      },
    ],
  };
};
