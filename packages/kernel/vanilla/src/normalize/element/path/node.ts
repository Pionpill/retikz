import type { IRNodeTarget } from '@retikz/core';
import { Anchor, CenterAnchor, isAnchor } from '@retikz/core';

import { RetikzVanillaError, RetikzVanillaErrorCode } from '../../../error';

/** 纯数字识别 `A.30` / `A.-45` / `A.180.5` */
const ANGLE_RE = /^-?\d+(\.\d+)?$/;

const DECIMAL_NUMBER_RE = /^-?\d+\.\d+$/;

/**
 * 将字符串形式的节点引用简写解析为标准 `IRNodeTarget` 对象
 * @description 支持 `'id'`、`'id.anchor'`（标准方位锚点或 `'center'`）及 `'id.角度'`（如 `'A.30'`）；若节点 ID 含小数点或使用形状专属锚点，请直接传对象形式
 * @param s 字符串节点引用简写
 * @returns 标准节点目标对象
 * @throws 输入形如小数、节点 ID 为空、角度非有限或锚点名称未知时抛出 `RetikzVanillaError`
 */
export const parseNodeTarget = (s: string): IRNodeTarget => {
  if (DECIMAL_NUMBER_RE.test(s)) {
    throw new RetikzVanillaError(
      RetikzVanillaErrorCode.Normalize,
      `parseNodeTarget: '${s}' looks like a numeric coordinate; use [x, y] for coordinates or object form for ids containing '.'`,
    );
  }

  const dot = s.indexOf('.');
  const id = dot < 0 ? s : s.slice(0, dot);

  // 空 id（`''` / `'.top'`）fail-fast——否则产出 NodeTargetSchema 非法的 `{ id: '' }`，
  // 流到 compile 会误报"undefined node id ''"（拼写错误被当成缺节点）
  if (id.trim().length === 0) {
    throw new RetikzVanillaError(RetikzVanillaErrorCode.Normalize, `parseNodeTarget: empty node id in '${s}'`);
  }

  if (dot < 0) return { id };

  const tail = s.slice(dot + 1);
  if (ANGLE_RE.test(tail)) {
    const anchor = Number(tail);
    if (!Number.isFinite(anchor)) {
      throw new RetikzVanillaError(RetikzVanillaErrorCode.Normalize, `parseNodeTarget: non-finite angle in '${s}'`);
    }
    return { id, anchor };
  }

  if (!isAnchor(tail)) {
    throw new RetikzVanillaError(
      RetikzVanillaErrorCode.Normalize,
      `parseNodeTarget: unknown anchor '${tail}' in '${s}' (supports: ${[CenterAnchor.Center, ...Object.values(Anchor)].join(', ')}); for ids containing '.' or shape-specific anchors, use the object form { id, anchor }`,
    );
  }

  return { id, anchor: tail };
};
