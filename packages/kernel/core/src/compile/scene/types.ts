import type { CanonicalDropShadow } from '../../contract';
import type { IRPosition } from '../../schemas';

/** 自动 viewBox 的当前 frame 几何贡献 */
export type LayoutBoundsContribution = {
  /** 包络装饰的可见范围，需要沿祖先裁剪收敛 */
  decoration?: true;
  /** 当前 frame 中的几何点 */
  boundsPoints: Array<IRPosition>;
  /** 与该点集关联的阴影外溢 */
  shadow?: CanonicalDropShadow;
  /** 为 true 时跳过该贡献的父布局占位汇总；省略或 false 时正常参与，不影响实际几何边界 */
  skipAllocation?: boolean;
};

/** 元素本地可见边界的一项贡献，独立保留阴影语义 */
export type CompileBounds = {
  /** 本地边界点 */
  boundsPoints: ReadonlyArray<IRPosition>;
  /** 本项阴影 */
  shadow?: CanonicalDropShadow;
  /** 外框等装饰边界，祖先 clip 可裁减其可见范围 */
  decoration?: boolean;
};
