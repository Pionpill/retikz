import type { ValueOf } from '@retikz/foundation';

/** 扩展包内置的节点连接面名称常量，用于在节点样式与 Core 注册表中标识对应连接面 */
export const BuiltinExtensionBoundaryName = {
  /** 四向主轴端口连接面，仅吸附至上、右、下、左四条边的中点 */
  Cardinal: 'cardinal',
  /** 左右双端口连接面，仅吸附至左右两侧边缘端口 */
  HorizontalPorts: 'horizontalPorts',
  /** 上下双端口连接面，仅吸附至上下两侧边缘端口 */
  VerticalPorts: 'verticalPorts',
  /** 八向罗盘端口连接面，按 45 度扇区吸附至八个标准方向锚点 */
  Compass: 'compass',
  /** 胶囊形外包络连接面，沿短轴以半圆封口 */
  Capsule: 'capsule',
  /** 圆角矩形连接面，按指定圆角半径计算连线落点 */
  RoundedRect: 'roundedRect',
  /** 多槽位端口连接面，在启用的边上均匀分布多个吸附端口 */
  SidePorts: 'sidePorts',
  /** 四向独立边距矩形连接面，允许四边分别外扩或内缩 */
  PaddedRect: 'paddedRect',
  /** 中心点连接面，所有连线与方向锚点均汇聚到节点中心或其偏移点 */
  Center: 'center',
} as const;

/** 扩展包内置连接面名称的联合类型 */
export type BuiltinExtensionBoundaryName = ValueOf<typeof BuiltinExtensionBoundaryName>;
