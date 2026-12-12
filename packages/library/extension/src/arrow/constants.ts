import type { ValueOf } from '@retikz/foundation';

/** `@retikz/extension` 提供的可选箭头名称常量，用于引用或按名注册对应的箭头定义 */
export const BuiltinExtensionArrowName = {
  /** 实心菱形箭头，前后对称的菱形填充端点 */
  Diamond: 'diamond',
  /** 空心菱形箭头，默认圆角连接的描边菱形端点 */
  OpenDiamond: 'openDiamond',
  /** 垂直阻断线端点，在路径末端绘制一条垂直于连线方向的短线 */
  Bar: 'bar',
  /** 三叉端点，由三条从尾部向尖端扇形展开的直线组成 */
  CrowFoot: 'crowFoot',
  /** 开放直线倒钩箭头，由两条交汇于尖端的无填充折线组成 */
  StraightBarb: 'straightBarb',
  /** 实心风筝形箭头，前端较长、后端较短的不对称菱形填充端点 */
  Kite: 'kite',
  /** 空心风筝形箭头，前端较长、后端较短的不对称圆角描边菱形端点 */
  OpenKite: 'openKite',
  /** 实心方形箭头，正方形填充端点 */
  Square: 'square',
  /** 空心方形箭头，默认圆角连接的正方形描边端点 */
  OpenSquare: 'openSquare',
} as const;

/** `@retikz/extension` 提供的可选箭头名称联合类型 */
export type BuiltinExtensionArrowName = ValueOf<typeof BuiltinExtensionArrowName>;
