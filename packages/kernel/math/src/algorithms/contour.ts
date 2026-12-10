import { DEFAULT_EPSILON } from '../constants';
import type { Position } from '../primitives';
import {
  DEG_TO_RAD,
  RAD_TO_DEG,
  alignAngleSweep,
  isAngleWithinArcSweep,
  normalizeSignedDegrees,
  pointAtArcAngle,
  vector2,
} from '../primitives';
import { intersectRayWithArc } from './arc-intersection';
import { intersect } from './intersect';

/** 直线段：从 `from` 到 `to` 的有向线段 */
export type LineSegment = {
  /** 段类型标识 */
  kind: 'line';
  /** 起点坐标 `[x, y]` */
  from: Position;
  /** 终点坐标 `[x, y]` */
  to: Position;
};

/** 圆弧段：由圆心、半径、起止角（度）与扫描方向定义 */
export type ArcSegment = {
  /** 段类型标识 */
  kind: 'arc';
  /** 圆心坐标 `[x, y]` */
  center: Position;
  /** 圆弧半径（使用当前绘图坐标单位） */
  radius: number;
  /** 起始角（度；屏幕坐标系下 `0°` 指向 `+x`，`90°` 指向 `+y`） */
  startAngle: number;
  /** 终止角（度） */
  endAngle: number;
  /**
   * 是否沿屏幕坐标系逆时针扫描；`false` 或省略时为顺时针（角度递增）
   * @default false
   */
  counterClockwise?: boolean;
};

/** 轮廓段：组成开放或闭合轮廓的直线段或圆弧段 */
export type ContourSegment = LineSegment | ArcSegment;

/** 渲染无关的轮廓路径命令，描述移动、直线、圆弧与闭合 */
export type ContourCommand =
  | {
      /** 移动到目标坐标，不绘制线段 */
      kind: 'move';
      /** 移动目标坐标 */
      to: Position;
    }
  | {
      /** 从当前点绘制直线到目标坐标 */
      kind: 'line';
      /** 直线终点坐标 */
      to: Position;
    }
  | {
      /** 绘制圆弧段 */
      kind: 'arc';
      /** 圆弧中心坐标 */
      center: Position;
      /** 圆弧半径（使用当前绘图坐标单位） */
      radius: number;
      /** 圆弧起始角（度；`0°` 指向 `+x`） */
      startAngle: number;
      /** 圆弧终止角（度） */
      endAngle: number;
      /**
       * 是否沿屏幕坐标系逆时针扫描；`false` 或省略时为顺时针
       * @default false
       */
      counterClockwise?: boolean;
    }
  | {
      /** 闭合当前轮廓子路径 */
      kind: 'close';
    };

/** 轮廓接缝处的圆角（fillet）求解结果 */
export type FilletSolution = {
  /** 前段切点（前段裁短后的新终点） */
  tangentInPoint: Position;
  /** 后段切点（后段裁短后的新起点） */
  tangentOutPoint: Position;
  /** 圆角圆心坐标 */
  center: Position;
  /** 实际生效的圆角半径（可能因相邻段长度不足而小于请求半径） */
  radius: number;
  /** 圆角弧起始角（度，从 `center` 指向 `tangentInPoint`） */
  startAngle: number;
  /** 圆角弧终止角（度，从 `center` 指向 `tangentOutPoint`） */
  endAngle: number;
  /** 圆角弧是否沿屏幕坐标系逆时针扫描 */
  counterClockwise: boolean;
  /** 为 `true` 时表示可用空间不足以倒角，该接缝保留原尖角 */
  clampedToZero: boolean;
};

/**
 * 段的「偏移线 / 弧」：把段朝 fillet 圆心侧平移 / 缩放 r
 * @description fillet 圆心是两段各自偏移 r 后的交点。line 偏移成平行线；arc 偏移成同心弧（半径 ±r）
 *   返回用于求交的表示（直线 = 过 point 的方向 dir 线；圆 = center + radius）
 */
type Offset =
  | { kind: 'line'; point: Position; dir: Position } // 过 point、方向 dir 的直线
  | { kind: 'circle'; center: Position; radius: number };

/** 段起点 */
const segmentStart = (seg: ContourSegment): Position =>
  seg.kind === 'line' ? seg.from : pointAtArcAngle(seg.center, seg.radius, seg.startAngle);

/** 段终点 */
const segmentEnd = (seg: ContourSegment): Position =>
  seg.kind === 'line' ? seg.to : pointAtArcAngle(seg.center, seg.radius, seg.endAngle);

/**
 * 段在某端的「行进切线」单位向量
 * @description atStart=true 取起点处沿行进方向的切线，否则取终点处。line 两端切线相同；
 *   arc 切线垂直于半径，方向随 counterClockwise 翻转（CW: (-sinθ, cosθ)，CCW: (sinθ, -cosθ)）
 */
const tangentAt = (seg: ContourSegment, atStart: boolean): Position => {
  if (seg.kind === 'line') return vector2.normalize([seg.to[0] - seg.from[0], seg.to[1] - seg.from[1]]);

  const angleDeg = atStart ? seg.startAngle : seg.endAngle;
  const rad = angleDeg * DEG_TO_RAD;
  const sign = seg.counterClockwise ? -1 : 1;

  return [-Math.sin(rad) * sign, Math.cos(rad) * sign];
};

/**
 * 把一个点投影到段上、返回沿段的「已走比例」(line: t∈[0,1]；arc: 已扫角 / 总跨度)
 * @description 用于逐角夹紧：校验切点是否落在该段长度（弧用角度）内。返回 fraction 可能 <0 或 >1 表示越界
 */
const fractionAlong = (seg: ContourSegment, p: Position, fromStart: boolean): number => {
  if (seg.kind === 'line') {
    const ex = seg.to[0] - seg.from[0];
    const ey = seg.to[1] - seg.from[1];
    const len2 = ex * ex + ey * ey;

    // len2 是平方长度，阈值取 DEFAULT_EPSILON²，使等效长度阈值与线性容差量纲一致
    if (len2 < DEFAULT_EPSILON * DEFAULT_EPSILON) return 0;

    // p 在 from→to 上的参数 t；fromStart 量「占整段比例」、否则量「自 to 反向的比例」
    const t = ((p[0] - seg.from[0]) * ex + (p[1] - seg.from[1]) * ey) / len2;

    return fromStart ? t : 1 - t;
  }

  // arc：p 相对圆心的角，量 |从端点到 p 的扫描角| / |总跨度|
  const angle = Math.atan2(p[1] - seg.center[1], p[0] - seg.center[0]) * RAD_TO_DEG;
  const span = Math.abs(seg.endAngle - seg.startAngle);
  if (span < DEFAULT_EPSILON) return 0;

  const ccw = seg.counterClockwise ?? false;
  const ref = fromStart ? seg.startAngle : seg.endAngle;

  // 从 ref 出发、沿（fromStart ? 扫描方向 : 反扫描方向）量到 angle 的非负角差
  const goingCcw = fromStart ? ccw : !ccw;
  const raw = goingCcw ? ref - angle : angle - ref;
  const swept = normalizeSignedDegrees(raw);

  return swept / span;
};

/**
 * 段朝 fillet 圆心侧偏移 r：line→平行线、arc→同心圆
 * @description fillet 圆心所在侧由接缝转向 turnSign 决定（叉积 tIn×tOut）：凸角圆心在轮廓内侧、
 *   凹角（反向转）圆心在外侧（弧仍嵌入凹槽）；故偏移侧 = 行进方向左手 (-dy, dx) 乘 turnSign 符号
 *   arc 同心偏移返回 radius−r 主候选；±r 两候选由 offsetSegmentAlt 补齐、求交后按真实距离校验择优
 */
const offsetSegment = (seg: ContourSegment, r: number, turnSign: number, atEnd: boolean, dir: Position): Offset => {
  if (seg.kind === 'line') {
    // 圆心侧法向 = 行进方向左手 (-dy, dx) × turnSign 符号（凸角内侧 / 凹角外侧）
    const sign = turnSign >= 0 ? 1 : -1;
    const normal: Position = [-dir[1] * sign, dir[0] * sign];
    const base = atEnd ? seg.to : seg.from;

    return { kind: 'line', point: [base[0] + normal[0] * r, base[1] + normal[1] * r], dir };
  }

  // arc 同心偏移：圆心方向 = 从圆周点指向圆心（内法向朝圆心）或反向，取决于转向 vs 弧凸向
  // fillet 圆心到 arc 距离须为 r：若 fillet 圆心在 arc 凸侧外 → radius+r，在凹侧（含圆心侧）→ radius-r
  // 由 turnSign 与 arc 行进方向共同决定；统一返回两个候选同心圆，求交时择优
  // 此处返回 radius - r 的同心圆作主候选；offsetSegmentAlt 给 radius + r
  return { kind: 'circle', center: seg.center, radius: seg.radius - r };
};

/** arc 段内侧偏移的另一候选（radius + r），与 offsetSegment 配合枚举 */
const offsetSegmentAlt = (seg: ArcSegment, r: number): Offset => ({
  kind: 'circle',
  center: seg.center,
  radius: seg.radius + r,
});

/** 点到直线（无限延长）的有符号垂足点 */
const footOnLine = (p: Position, base: Position, dir: Position): Position => {
  const t = (p[0] - base[0]) * dir[0] + (p[1] - base[1]) * dir[1];
  return [base[0] + dir[0] * t, base[1] + dir[1] * t];
};

/** 将切点与圆心转换为沿轮廓行进方向的圆弧 */
const buildFilletSolution = (
  center: Position,
  tangentInPoint: Position,
  tangentOutPoint: Position,
  radius: number,
  turnSign: number,
): FilletSolution => {
  // fillet 弧从 tInPt 扫到 tOutPt，方向与轮廓绕向一致：凸角同绕向、凹角反向
  // atan2 只给 [-180, 180] 主值；跨 ±180° 时需按扫描方向对齐成小弧，避免 SVG/Canvas 走远端大弧
  const startAngle = Math.atan2(tangentInPoint[1] - center[1], tangentInPoint[0] - center[0]) * RAD_TO_DEG;
  const endAngle = Math.atan2(tangentOutPoint[1] - center[1], tangentOutPoint[0] - center[0]) * RAD_TO_DEG;

  // turnSign>0（叉积正，y-down 下为顺时针转弯凸角）→ CW（counterClockwise=false）；凹角反向
  const counterClockwise = turnSign < 0;
  const adjusted = alignAngleSweep(startAngle, endAngle, counterClockwise);

  return {
    tangentInPoint,
    tangentOutPoint,
    center,
    radius,
    startAngle: adjusted.start,
    endAngle: adjusted.end,
    counterClockwise,
    clampedToZero: false,
  };
};

/** 点到垂足的欧氏距离 */
const distanceToLineFoot = (p: Position, foot: Position): number => Math.hypot(p[0] - foot[0], p[1] - foot[1]);

/**
 * fillet 圆心 → 段上切点
 * @description line：圆心在直线上的垂足。arc：圆心与 arc 圆心连线 ∩ arc 圆周（朝 fillet 圆心一侧）。
 *   切点须落在段几何上（line 在线上、arc 在弧角度区间内）才有效，否则返回 undefined
 */
const tangentPointOn = (
  seg: ContourSegment,
  filletCenter: Position,
  radius: number,
  direction: Position,
): Position | undefined => {
  if (seg.kind === 'line') {
    return footOnLine(filletCenter, seg.from, direction);
  }

  // arc：切点在 arc 圆周上、位于 arc 圆心 → fillet 圆心 方向（或反向，取较近 fillet 圆心者）
  const vx = filletCenter[0] - seg.center[0];
  const vy = filletCenter[1] - seg.center[1];
  const distance = Math.hypot(vx, vy);
  if (distance < DEFAULT_EPSILON) return undefined;

  const ux = vx / distance;
  const uy = vy / distance;

  // fillet 圆心在 arc 外（distance≈radius+r）→ 切点朝 fillet 圆心；在内（distance≈radius−r）→ 同向
  const candidates: Array<Position> = [
    [seg.center[0] + ux * seg.radius, seg.center[1] + uy * seg.radius],
    [seg.center[0] - ux * seg.radius, seg.center[1] - uy * seg.radius],
  ];
  let best: Position | undefined;
  let bestError = Infinity;

  for (const candidate of candidates) {
    const angle = Math.atan2(candidate[1] - seg.center[1], candidate[0] - seg.center[0]) * RAD_TO_DEG;
    if (
      !isAngleWithinArcSweep({
        startAngleDeg: seg.startAngle,
        endAngleDeg: seg.endAngle,
        angleDeg: angle,
        toleranceDeg: 1e-6,
      })
    ) {
      continue;
    }

    // 切点到 fillet 圆心距离应 ≈ radius
    const error = Math.abs(Math.hypot(candidate[0] - filletCenter[0], candidate[1] - filletCenter[1]) - radius);
    if (error < bestError) {
      bestError = error;
      best = candidate;
    }
  }

  // 相对容差按 radius / 坐标量级缩放，与 attempt 的圆心距判据同口径
  const tolerance = 1e-6 * Math.max(1, radius, Math.abs(filletCenter[0]), Math.abs(filletCenter[1]));

  return bestError <= tolerance ? best : undefined;
};

/** 创建夹紧到零的尖角占位解 */
const createClampedFillet = (corner: Position): FilletSolution => ({
  tangentInPoint: corner,
  tangentOutPoint: corner,
  center: corner,
  radius: 0,
  startAngle: 0,
  endAngle: 0,
  counterClockwise: false,
  clampedToZero: true,
});

/**
 * 解算一个接缝（segA 终点 = segB 起点）的 fillet
 * @description segA / segB 至少一为 line（arc-arc 由调用方提前拒绝）；流程：
 *   1. 取接缝点 corner、前段到达切线 tIn、后段离开切线 tOut，叉积 turnSign 定转向（含内侧）
 *   2. 由两段「内侧偏移 r」求 fillet 圆心：候选交点中挑离两段距离均≈r、且落在 corner 内侧的那个
 *   3. 圆心到两段的垂足 / 投影点 = 两切点
 *   4. 逐角夹紧：切点须落在两段剩余长度内（fraction∈[0,1]），越界则缩 r 重解；r→0 标记不倒
 */
const solveFillet = (segA: ContourSegment, segB: ContourSegment, r: number): FilletSolution => {
  const corner = segmentEnd(segA);
  const tIn = tangentAt(segA, false); // 前段终点处行进方向
  const tOut = tangentAt(segB, true); // 后段起点处行进方向
  const turnSign = vector2.cross(tIn, tOut);

  // ⚡相接直边的切距为 r·tan(转角/2)，无需构造两条偏移线并搜索圆心候选
  if (
    segA.kind === 'line' &&
    segB.kind === 'line' &&
    r > DEFAULT_EPSILON &&
    segA.to[0] === segB.from[0] &&
    segA.to[1] === segB.from[1] &&
    Math.abs(turnSign) > DEFAULT_EPSILON
  ) {
    const dot = vector2.dot(tIn, tOut);
    const tangentDistance = r * (dot >= 0 ? Math.abs(turnSign) / (1 + dot) : (1 - dot) / Math.abs(turnSign));
    const inLength = Math.hypot(corner[0] - segA.from[0], corner[1] - segA.from[1]);
    const outLength = Math.hypot(segB.to[0] - corner[0], segB.to[1] - corner[1]);
    if (tangentDistance <= Math.min(inLength, outLength) / 2 && Math.min(inLength, outLength) > DEFAULT_EPSILON) {
      const tangentInPoint: Position = [corner[0] - tangentDistance * tIn[0], corner[1] - tangentDistance * tIn[1]];
      const tangentOutPoint: Position = [corner[0] + tangentDistance * tOut[0], corner[1] + tangentDistance * tOut[1]];
      const signedRadius = Math.sign(turnSign) * r;
      const center: Position = [tangentInPoint[0] - signedRadius * tIn[1], tangentInPoint[1] + signedRadius * tIn[0]];
      return buildFilletSolution(center, tangentInPoint, tangentOutPoint, r, turnSign);
    }
  }

  const attempt = (radius: number): FilletSolution | undefined => {
    if (radius <= DEFAULT_EPSILON) return undefined;

    // 收集 fillet 圆心候选
    const offA = offsetSegment(segA, radius, turnSign, true, tIn);
    const offB = offsetSegment(segB, radius, turnSign, false, tOut);
    const candidates: Array<Position> = [];

    const pushIntersections = (oa: Offset, ob: Offset): void => {
      switch (oa.kind) {
        case 'line': {
          if (ob.kind === 'line') {
            const p = intersect.lineLine({
              a1: oa.point,
              a2: [oa.point[0] + oa.dir[0], oa.point[1] + oa.dir[1]],
              b1: ob.point,
              b2: [ob.point[0] + ob.dir[0], ob.point[1] + ob.dir[1]],
            });
            if (p) candidates.push(p);
          } else {
            candidates.push(
              ...intersect.lineCircle({ origin: oa.point, direction: oa.dir, center: ob.center, radius: ob.radius }),
            );
          }
          break;
        }
        case 'circle': {
          if (ob.kind === 'line') {
            candidates.push(
              ...intersect.lineCircle({ origin: ob.point, direction: ob.dir, center: oa.center, radius: oa.radius }),
            );
          }
          break;
        }
      }
    };

    pushIntersections(offA, offB);

    // arc 段有 ±r 两个同心候选，补充枚举
    if (segA.kind === 'arc') pushIntersections(offsetSegmentAlt(segA, radius), offB);
    if (segB.kind === 'arc') pushIntersections(offA, offsetSegmentAlt(segB, radius));

    // 挑选：圆心到两段距离均≈radius、两切点都落在各自段参数区间内、且最靠近 corner
    // 参数区间过滤剔除落在边延长线上的伪解（line-arc 时尤其关键）
    let best: { center: Position; tangentInPoint: Position; tangentOutPoint: Position } | undefined;
    let bestDistance = Infinity;

    for (const candidate of candidates) {
      const tangentInPoint = tangentPointOn(segA, candidate, radius, tIn);
      const tangentOutPoint = tangentPointOn(segB, candidate, radius, tOut);
      if (!tangentInPoint || !tangentOutPoint) continue;

      // 圆心须真实距两段 == radius；相对容差按 radius / 坐标量级缩放，避免大坐标下浮点误差误拒合法候选
      const tolerance = 1e-6 * Math.max(1, radius, Math.abs(corner[0]), Math.abs(corner[1]));
      if (
        (segA.kind === 'line' && Math.abs(distanceToLineFoot(candidate, tangentInPoint) - radius) > tolerance) ||
        (segB.kind === 'line' && Math.abs(distanceToLineFoot(candidate, tangentOutPoint) - radius) > tolerance)
      )
        continue;

      const inFraction = fractionAlong(segA, tangentInPoint, false); // 从 segA 终点反向量（剩余比例）
      const outFraction = fractionAlong(segB, tangentOutPoint, true); // 从 segB 起点正向量

      // 切点须在段上且不超过段中点（≤0.5），确保单段双角无重叠；负值是延长线伪解
      if (inFraction < -1e-7 || inFraction > 0.5 + 1e-7 || outFraction < -1e-7 || outFraction > 0.5 + 1e-7) continue;

      const distance = Math.hypot(candidate[0] - corner[0], candidate[1] - corner[1]);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { center: candidate, tangentInPoint, tangentOutPoint };
      }
    }

    if (!best) return undefined;

    return buildFilletSolution(best.center, best.tangentInPoint, best.tangentOutPoint, radius, turnSign);
  };

  // 逐角夹紧：请求 r 直接合法则原值采用；否则在 [0, r] 二分搜索最大可行半径，仍无解则本角不倒
  const direct = attempt(r);
  if (direct) return direct;

  let lo = 0;
  let hi = r;
  let bestSolution: FilletSolution | undefined;

  for (let iter = 0; iter < 48; iter++) {
    const mid = (lo + hi) / 2;
    const solution = attempt(mid);
    if (solution) {
      bestSolution = solution;
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return bestSolution ?? createClampedFillet(corner);
};

/** emit 单段主体（line → line 命令到 end；arc → 裁剪角度的 arc 命令到 end），起点由调用方先 move/前段给出 */
const emitSegmentBody = (
  seg: ContourSegment,
  start: Position,
  end: Position,
  commands: Array<ContourCommand>,
): void => {
  if (seg.kind === 'line') {
    commands.push({ kind: 'line', to: end });
    return;
  }

  const originalSweep = Math.abs(seg.endAngle - seg.startAngle);
  if (
    originalSweep >= 360 - DEFAULT_EPSILON &&
    vector2.length([start[0] - end[0], start[1] - end[1]]) < DEFAULT_EPSILON
  ) {
    const adjusted = alignAngleSweep(seg.startAngle, seg.endAngle, seg.counterClockwise ?? false);
    commands.push({
      kind: 'arc',
      center: seg.center,
      radius: seg.radius,
      startAngle: adjusted.start,
      endAngle: adjusted.end,
      counterClockwise: seg.counterClockwise,
    });

    return;
  }

  // arc：起点角 / 终点角 = start / end 相对圆心的角，扫描方向不变
  const startAngle = Math.atan2(start[1] - seg.center[1], start[0] - seg.center[0]) * RAD_TO_DEG;
  const endAngle = Math.atan2(end[1] - seg.center[1], end[0] - seg.center[0]) * RAD_TO_DEG;
  const adjusted = alignAngleSweep(startAngle, endAngle, seg.counterClockwise ?? false);
  commands.push({
    kind: 'arc',
    center: seg.center,
    radius: seg.radius,
    startAngle: adjusted.start,
    endAngle: adjusted.end,
    counterClockwise: seg.counterClockwise,
  });
};

/**
 * 按顶点顺序构造闭合有向线段环，末段连接最后一个顶点与首个顶点
 * @description 空数组返回空数组；单顶点产生自连接线段，双顶点产生方向相反的两段。保留输入绕向与重复顶点，线段端点直接复用输入坐标引用
 * @param vertices 按边界顺序排列的顶点列表
 * @returns 首尾相接的有向直线段数组
 */
export const verticesToSegments = (vertices: Array<Position>): Array<LineSegment> =>
  vertices.map((from, index) => ({ kind: 'line', from, to: vertices[(index + 1) % vertices.length] }));

/**
 * 为轮廓的每个接缝求解相切圆角
 * @description 返回数组与接缝一一对应：下标 `i` 对应第 `i` 段终点与下一段起点之间的接缝。相邻段空间不足时会自动夹紧半径（极端情况标记 `clampedToZero: true` 保留尖角）。当 `closed` 为 `false` 时，末位补充 `clampedToZero: true` 占位，使返回长度恒等于 `segments.length`，便于直接传给 `buildContourCommands` 与 `intersectContourRay`
 * @param segments 连续的轮廓段序列
 * @param cornerRadius 期望圆角半径；省略、不大于 0 或段数少于 2 时返回空数组
 * @param closed 是否为闭合轮廓（闭合时包含末段与首段的环绕接缝），默认 `true`
 * @returns 各接缝的圆角求解列表；遇到需要倒角的圆弧-圆弧接缝时返回 `undefined`
 * @example
 * ```ts
 * import { buildContourCommands, solveContourFillets, verticesToSegments } from '@retikz/math';
 *
 * const segments = verticesToSegments([[0, 0], [100, 0], [100, 60], [0, 60]]);
 * const fillets = solveContourFillets(segments, 8) ?? [];
 * const commands = buildContourCommands(segments, fillets);
 * ```
 */
export const solveContourFillets = (
  segments: Array<ContourSegment>,
  cornerRadius?: number,
  closed = true,
): Array<FilletSolution> | undefined => {
  if (cornerRadius === undefined || cornerRadius <= 0 || segments.length < 2) return [];

  const n = segments.length;
  const out: Array<FilletSolution> = [];

  for (let i = 0; i < n; i++) {
    // 开放折线无环绕接缝：末段（i=n-1）后没有「下一段」，置 clampedToZero 占位（不倒、保持尖末点）
    if (!closed && i === n - 1) {
      out.push(createClampedFillet(segmentEnd(segments[i])));
      continue;
    }

    const segA = segments[i];
    const segB = segments[(i + 1) % n];
    if (segA.kind === 'arc' && segB.kind === 'arc') return undefined;
    out.push(solveFillet(segA, segB, cornerRadius));
  }

  return out;
};

/**
 * 将轮廓段与已求解的圆角组装为渲染无关的路径命令序列
 * @description `fillets` 为空时直接输出原轮廓；非空时须与同一 `segments` 和 `closed` 配对（由 `solveContourFillets` 生成），逐段裁剪并在未夹零的接缝处插入圆角弧
 * @param segments 轮廓段序列
 * @param fillets 各接缝的圆角解列表，默认 `[]`
 * @param closed 是否在末尾追加 `close` 命令，默认 `true`
 * @returns 轮廓路径命令序列；`segments` 为空时返回空数组
 */
export const buildContourCommands = (
  segments: Array<ContourSegment>,
  fillets: Array<FilletSolution> = [],
  closed = true,
): Array<ContourCommand> => {
  const n = segments.length;
  if (n === 0) return [];

  // passthrough：原尖角轮廓
  if (fillets.length === 0) {
    const commands: Array<ContourCommand> = [];
    segments.forEach((seg, i) => {
      if (i === 0) commands.push({ kind: 'move', to: segmentStart(seg) });
      emitSegmentBody(seg, segmentStart(seg), segmentEnd(seg), commands);
    });
    if (closed) commands.push({ kind: 'close' });

    return commands;
  }

  const commands: Array<ContourCommand> = [];

  // 段 i 的有效起点 = 上一接缝 fillet 出点（若该接缝未夹零），有效终点 = 本接缝 fillet 入点
  for (let i = 0; i < n; i++) {
    const seg = segments[i];

    // 开放折线 i=0 无「上一接缝」（环绕缝在 filletContour 已置 clampedToZero 占位），故起点 = 段原起点
    const prevFillet = fillets[(i - 1 + n) % n];
    const thisFillet = fillets[i];
    const start = prevFillet.clampedToZero ? segmentStart(seg) : prevFillet.tangentOutPoint;
    const end = thisFillet.clampedToZero ? segmentEnd(seg) : thisFillet.tangentInPoint;
    if (i === 0) commands.push({ kind: 'move', to: start });
    emitSegmentBody(seg, start, end, commands);
    if (!thisFillet.clampedToZero) {
      commands.push({
        kind: 'arc',
        center: thisFillet.center,
        radius: thisFillet.radius,
        startAngle: thisFillet.startAngle,
        endAngle: thisFillet.endAngle,
        counterClockwise: thisFillet.counterClockwise,
      });
    }
  }

  if (closed) commands.push({ kind: 'close' });

  return commands;
};

/**
 * 计算从起点射向目标点的射线与轮廓（含可选圆角）的最近正向交点
 * @description 射线方向为 `toward - rayOrigin`；`fillets` 为空时直接与原轮廓求交，非空时与圆角裁剪后的有效段及圆角弧求交，返回沿射线最近的正向交点
 * @param segments 轮廓段序列
 * @param rayOrigin 射线起点坐标
 * @param toward 射线指向的目标点坐标（与 `rayOrigin` 重合时返回 `undefined`）
 * @param fillets 与 `segments` 配对的圆角求解列表，默认 `[]`
 * @returns 最近正向交点坐标；无交点或方向退化时返回 `undefined`
 */
export const intersectContourRay = (
  segments: Array<ContourSegment>,
  rayOrigin: Position,
  toward: Position,
  fillets: Array<FilletSolution> = [],
): Position | undefined => {
  const rawDirection: Position = [toward[0] - rayOrigin[0], toward[1] - rayOrigin[1]];
  const directionLength = vector2.length(rawDirection);
  if (directionLength < 1e-12) return undefined;

  const direction: Position = [rawDirection[0] / directionLength, rawDirection[1] / directionLength];

  const n = segments.length;
  let best = Infinity;

  const considerLine = (a: Position, b: Position): void => {
    // ray(rayOrigin + s·direction) ∩ segment[a,b]
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const det = direction[0] * -ey - -ex * direction[1];
    if (Math.abs(det) < 1e-12) return;

    const ax = a[0] - rayOrigin[0];
    const ay = a[1] - rayOrigin[1];
    const s = (ax * -ey - -ex * ay) / det;
    const t = (direction[0] * ay - ax * direction[1]) / det;
    if (s <= DEFAULT_EPSILON || s >= best) return;
    if (t >= -DEFAULT_EPSILON && t <= 1 + DEFAULT_EPSILON) best = s;
  };

  const considerArc = (center: Position, radius: number, startAngle: number, endAngle: number, ccw: boolean): void => {
    // 把 (start, end) 规范成与 ccw 一致的有向区间，再喂给 intersectRayWithArc
    const aligned = alignAngleSweep(startAngle, endAngle, ccw);
    const hits = intersectRayWithArc({
      origin: rayOrigin,
      direction,
      center,
      radius,
      startAngleDeg: aligned.start,
      endAngleDeg: aligned.end,
    });

    for (const s of hits) {
      if (s > DEFAULT_EPSILON && s < best) best = s;
    }
  };

  if (fillets.length === 0) {
    for (let i = 0; i < n; i++) {
      const seg = segments[i];
      if (seg.kind === 'line') considerLine(seg.from, seg.to);
      else considerArc(seg.center, seg.radius, seg.startAngle, seg.endAngle, seg.counterClockwise ?? false);
    }
  } else {
    for (let i = 0; i < n; i++) {
      const seg = segments[i];
      const prevFillet = fillets[(i - 1 + n) % n];
      const thisFillet = fillets[i];
      const start = prevFillet.clampedToZero ? segmentStart(seg) : prevFillet.tangentOutPoint;
      const end = thisFillet.clampedToZero ? segmentEnd(seg) : thisFillet.tangentInPoint;
      if (seg.kind === 'line') {
        considerLine(start, end);
      } else {
        const startAngle = Math.atan2(start[1] - seg.center[1], start[0] - seg.center[0]) * RAD_TO_DEG;
        const endAngle = Math.atan2(end[1] - seg.center[1], end[0] - seg.center[0]) * RAD_TO_DEG;
        considerArc(seg.center, seg.radius, startAngle, endAngle, seg.counterClockwise ?? false);
      }

      if (!thisFillet.clampedToZero) {
        considerArc(
          thisFillet.center,
          thisFillet.radius,
          thisFillet.startAngle,
          thisFillet.endAngle,
          thisFillet.counterClockwise,
        );
      }
    }
  }

  if (!Number.isFinite(best)) return undefined;

  return [rayOrigin[0] + direction[0] * best, rayOrigin[1] + direction[1] * best];
};
