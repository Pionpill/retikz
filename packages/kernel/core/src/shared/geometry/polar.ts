import { pointAtArcAngle } from '@retikz/math';
import type { Position } from '@retikz/math';

import { RetikzCoreError, RetikzCoreErrorCode } from '../../error';
import type { SharedPolarPosition } from '../position';

/** 将极坐标输入转换为可参与几何计算的位置 */
export const polar = {
  /**
   * 将角度和距离转换为平面坐标，支持嵌套的参考原点
   * @description 原点为节点 id 时报告错误，需由编译器先找到该节点的位置
   */
  toPosition: (p: SharedPolarPosition): Position => {
    let origin: Position;
    if (!p.origin) {
      origin = [0, 0];
    } else if (typeof p.origin === 'string') {
      throw new RetikzCoreError(
        RetikzCoreErrorCode.Geometry,
        'polar.toPosition: cannot resolve string origin (node id) without node context; use the Scene compiler',
      );
    } else if (Array.isArray(p.origin)) {
      origin = p.origin;
    } else {
      origin = polar.toPosition(p.origin);
    }

    return pointAtArcAngle(origin, p.radius, p.angle);
  },
};
