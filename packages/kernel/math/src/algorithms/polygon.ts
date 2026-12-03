import type { Position } from '../primitives';

/** 简单多边形运算 */
export const polygon = {
  /**
   * 判断点是否位于简单多边形内部（射线奇偶规则）
   * @description 顶点按边界顺序提供即可，不限制凹凸性或顺逆时针绕向；点恰好落在边界上时结果未定义，调用方需按自身语义处理
   * @param vertices 多边形顶点列表；少于 3 个顶点时恒返回 `false`
   * @param p 待判断的目标点
   * @returns 点在多边形内部时返回 `true`
   * @remarks 复杂度：时间 O(n)，空间 O(1)，n 为顶点数
   */
  containsPoint: (vertices: Array<Position>, p: Position): boolean => {
    const n = vertices.length;
    if (n < 3) return false;

    let inside = false;
    const [px, py] = p;
    let previous = vertices[n - 1];
    let previousY = previous[1];
    let previousAbove = previousY > py;

    for (let i = 0; i < n; i++) {
      const current = vertices[i];
      const y = current[1];
      const above = y > py;
      if (above !== previousAbove) {
        const x = current[0];
        if (px < ((previous[0] - x) * (py - y)) / (previousY - y) + x) inside = !inside;
      }
      previous = current;
      previousY = y;
      previousAbove = above;
    }

    return inside;
  },
};
