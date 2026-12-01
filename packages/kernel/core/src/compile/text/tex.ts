import type { GroupPrimitive, PathCommand, PathPrimitive } from '../../contract';
import { combineOpacity, guardProviderOutput, createContractViolationError } from '../../resolve';
import type { IRTexContent } from '../../schemas';
import { assertProviderOutputNonNegative, BuiltinCompileWarningCode, snapshotProviderOutputJson } from '../shared';
import type { TextLinePaint, TextLayoutContext } from './types';

/** TeX 字形路径的绘制通道 */
export type LoweredTexPaint =
  | {
      /** 区分无绘制、继承当前颜色与显式颜色 */
      kind: 'none';
    }
  | {
      /** 区分无绘制、继承当前颜色与显式颜色 */
      kind: 'currentColor';
    }
  | {
      /** 区分无绘制、继承当前颜色与显式颜色 */
      kind: 'color';
      /** 显式颜色分支使用的颜色字符串 */
      value: string;
    };

/** renderer-agnostic 的单条 TeX 绘制路径 */
export type LoweredTexPath = Pick<PathPrimitive, 'dashPattern' | 'dashOffset' | 'shadow' | 'blendMode'> & {
  /** 字形描边端帽 */
  strokeLinecap?: PathPrimitive['lineCap'];
  /** 字形描边连接方式 */
  strokeLinejoin?: PathPrimitive['lineJoin'];
  /** 归一到 user units 的路径命令 */
  commands: Array<PathCommand>;
  /** 填充通道 */
  fill: LoweredTexPaint;
  /** 填充透明度 */
  fillOpacity?: number;
  /** 描边通道 */
  stroke: LoweredTexPaint;
  /** 描边宽度 */
  strokeWidth?: number;
  /** 描边透明度 */
  strokeOpacity?: number;
  /** 路径整体透明度 */
  opacity?: number;
  /** 填充规则 */
  fillRule?: 'nonzero' | 'evenodd';
};

/** renderer-agnostic 的 TeX 字形降解结果 */
export type LoweredTex = {
  /** 按绘制顺序排列的字形与装饰路径 */
  paths: Array<LoweredTexPath>;
  /** 公式布局宽度 */
  width: number;
  /** 公式从顶部到底部的总高度 */
  height: number;
  /** 公式基线以下的深度 */
  depth: number;
};

/** 校验数值约束并脱离 lowerTex 返回的公式结果 */
const snapshotLoweredTex = (value: LoweredTex): LoweredTex =>
  guardProviderOutput('lowerTex', () => {
    const snapshot = snapshotProviderOutputJson('lowerTex', value, 'result');
    assertProviderOutputNonNegative('lowerTex', snapshot.width, 'result.width');
    assertProviderOutputNonNegative('lowerTex', snapshot.height, 'result.height');
    assertProviderOutputNonNegative('lowerTex', snapshot.depth, 'result.depth');
    if (snapshot.depth > snapshot.height) {
      throw createContractViolationError('lowerTex emit produced result.depth greater than result.height.');
    }
    snapshot.paths.forEach((path, index) => {
      const pathName = `paths[${index}]`;
      assertProviderOutputNonNegative('lowerTex', path.strokeWidth, `${pathName}.strokeWidth`);
    });
    return snapshot;
  });

/** 按字号降解公式；宿主颜色由绘制阶段解析，无法解析时返回 null */
export type TexLowerer = (content: IRTexContent, style: { fontSize: number }) => LoweredTex | null;

/** 降解单个公式片段，报告不可用情况并快照提供者返回值 */
export const lowerTexSegment = (
  content: IRTexContent,
  fontSize: number,
  context: Pick<TextLayoutContext, 'lowerTex' | 'warn'>,
): LoweredTex | undefined => {
  if (!context.lowerTex) {
    context.warn(
      BuiltinCompileWarningCode.TexLowererMissing,
      `Inline math "${content.tex}" has no lowerTex injected; provide CompileOptions.lowerTex (from @retikz/tex). Segment skipped.`,
    );
    return undefined;
  }

  const lowered = context.lowerTex(content, { fontSize });
  if (lowered === null) {
    context.warn(BuiltinCompileWarningCode.TexInvalid, `Failed to render inline tex: ${content.tex}`);
    return undefined;
  }

  return snapshotLoweredTex(lowered);
};

/** 使用既有公式布局和当前宿主外观输出字形，不调用降解器 */
export const emitTexPrimitive = (
  layout: Pick<LoweredTex, 'paths' | 'height' | 'depth'>,
  paint: Pick<TextLinePaint, 'color' | 'opacity'>,
  originX: number,
  baselineY: number,
  round: (value: number) => number,
): GroupPrimitive => {
  /** 把 TeX paint 三态解析为 Scene paint */
  const materializeTexPaint = (glyphPaint: LoweredTexPaint, hostColor: string | undefined): string | undefined => {
    if (glyphPaint.kind === 'none') return undefined;
    if (glyphPaint.kind === 'color') return glyphPaint.value;
    return hostColor ?? 'currentColor';
  };

  const children = layout.paths.map((path): PathPrimitive => {
    const glyph: PathPrimitive = {
      type: 'path',
      commands: path.commands,
      fillRule: path.fillRule ?? 'evenodd',
    };
    if (path.shadow !== undefined) glyph.shadow = path.shadow;
    if (path.blendMode !== undefined) glyph.blendMode = path.blendMode;
    const fill = materializeTexPaint(path.fill, paint.color);
    if (fill !== undefined) {
      glyph.fill = fill;
      if (path.fillOpacity !== undefined) glyph.fillOpacity = path.fillOpacity;
    }

    const stroke = materializeTexPaint(path.stroke, paint.color);
    if (stroke !== undefined) {
      glyph.stroke = stroke;
      if (path.dashPattern !== undefined) glyph.dashPattern = path.dashPattern;
      if (path.dashOffset !== undefined) glyph.dashOffset = path.dashOffset;
      if (path.strokeLinecap !== undefined) glyph.lineCap = path.strokeLinecap;
      if (path.strokeLinejoin !== undefined) glyph.lineJoin = path.strokeLinejoin;
      if (path.strokeWidth !== undefined) glyph.strokeWidth = path.strokeWidth;
      if (path.strokeOpacity !== undefined) glyph.strokeOpacity = path.strokeOpacity;
    }

    const opacity = combineOpacity(path.opacity, paint.opacity);
    if (opacity !== undefined) glyph.opacity = opacity;

    return glyph;
  });

  return {
    type: 'group',
    transforms: [{ kind: 'translate', x: round(originX), y: round(baselineY - (layout.height - layout.depth)) }],
    children,
  };
};
