import type { CanonicalTheme } from '@retikz/core';
import { ThemeMode } from '@retikz/core';

import type { IRDiagramDefaults } from '../../schemas';

/**
 * 根据当前 Core Theme 生成内置的 Neutral Diagram 外框与标题区默认配置
 *
 * @param theme 当前生效的完整 Core Theme
 * @returns 内置基线的外框间距、内边距及标题/说明文本外观
 */
export const getDefaultDiagramTheme = (theme: CanonicalTheme): IRDiagramDefaults => ({
  frame: {
    padding: 16,
    titleDescriptionGap: 6,
    headingMainGap: 16,
    drawingLegendGap: 16,
    cornerRadius: 0,
  },
  presentation: {
    title: {
      style: {
        textColor: theme.mode === ThemeMode.Dark ? '#ffffff' : '#000000',
        opacity: 1,
        font: { size: 18, weight: 600 },
      },
      layout: { textAlign: 'start', lineHeight: 22 },
    },
    description: {
      style: {
        textColor: theme.colors.semantic.guide,
        opacity: 1,
        font: { size: 14, weight: 400 },
      },
      layout: { textAlign: 'start', lineHeight: 20 },
    },
  },
});
