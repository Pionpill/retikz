import type { ValueOf } from '@retikz/foundation';

/** `@retikz/extension` 提供的可选节点形状名称常量，用于引用或按名注册对应的形状定义 */
export const BuiltinExtensionShapeName = {
  /** 自定义顶点闭合轮廓形状 */
  Contour: 'contour',
  /** 十字形状，支持分别配置横竖臂宽与四向臂长 */
  Cross: 'cross',
  /** 扇形或圆环扇区形状，内外半径相等时退化为开放圆弧 */
  Sector: 'sector',
  /** 多角星形，由外尖与内凹交替顶点构成 */
  Star: 'star',
  /** 梯形，可指定短边方位与短长边比例 */
  Trapezoid: 'trapezoid',
  /** 平行四边形，可指定倾斜方向与倾角 */
  Parallelogram: 'parallelogram',
  /** 两侧带尖肩的长六边形 */
  Hexagon: 'hexagon',
  /** 圆柱形，由半椭圆端外轮廓与近端端盖分隔弧组成 */
  Cylinder: 'cylinder',
  /** 椭圆端胶囊形，由两段半椭圆端盖平滑连接而成的闭合轮廓 */
  EllipticCapsule: 'ellipticCapsule',
} as const;

/** `@retikz/extension` 提供的可选节点形状名称联合类型 */
export type BuiltinExtensionShapeName = ValueOf<typeof BuiltinExtensionShapeName>;
