import type { ValueOf } from '@retikz/foundation';

/** Extension 提供的可选路径标记 provider 名称 */
export const BuiltinExtensionMarkName = {
  /** 圆内加号标记（⊕） */
  Oplus: 'oplus',
  /** 圆内叉号标记（⊗） */
  Otimes: 'otimes',
  /** 辐射米字星标记（*） */
  Asterisk: 'asterisk',
  /** 沿切向水平短横标记（-） */
  Dash: 'dash',
  /** 空心五角星标记 */
  OpenStar: 'openStar',
  /** 等长 / 位宽刻度线标记 */
  Ticks: 'ticks',
  /** 多重沿线折角记号（> / >> / >>>） */
  Chevrons: 'chevrons',
  /** 居中实心正三角形标记 */
  Triangle: 'triangle',
  /** 居中空心正三角形标记 */
  OpenTriangle: 'openTriangle',
  /** 居中实心正五边形标记 */
  Pentagon: 'pentagon',
  /** 居中空心正五边形标记 */
  OpenPentagon: 'openPentagon',
  /** 半填充圆标记 */
  HalfCircle: 'halfCircle',
  /** 靶点（外环 + 内实心圆点）标记 */
  Bullseye: 'bullseye',
  /** 路径断口（双波浪 / 双折线）标记 */
  BreakMark: 'breakMark',
} as const;

/** Extension 路径标记 provider 名称取值 */
export type BuiltinExtensionMarkName = ValueOf<typeof BuiltinExtensionMarkName>;
