import type { ValueOf } from '@retikz/foundation';

/** Extension 提供的可选连接面 provider 名称 */
export const BuiltinExtensionBoundaryName = {
  /** 四向主轴端口（上、右、下、左中点） */
  Cardinal: 'cardinal',
  /** 左右双端口连接面 */
  HorizontalPorts: 'horizontalPorts',
  /** 上下双端口连接面 */
  VerticalPorts: 'verticalPorts',
  /** 八向罗盘端口连接面 */
  Compass: 'compass',
  /** 胶囊（跑道形）外包络连接面 */
  Capsule: 'capsule',
  /** 圆角矩形连接面 */
  RoundedRect: 'roundedRect',
  /** 按边等分多槽位端口连接面 */
  SidePorts: 'sidePorts',
  /** 四向独立边距矩形连接面 */
  PaddedRect: 'paddedRect',
  /** 中心点连接面 */
  Center: 'center',
} as const;

/** Extension 连接面 provider 名称取值 */
export type BuiltinExtensionBoundaryName = ValueOf<typeof BuiltinExtensionBoundaryName>;
