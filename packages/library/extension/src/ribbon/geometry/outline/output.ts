import type { IRPosition, PathCommand, PathPrimitive, CompiledPathAppearance } from '@retikz/core';

/**
 * 将闭合带状轮廓命令与已编译外观合成为场景路径图元
 * @description 始终写入填充及通用视觉属性（未指定填充色时依次回退至 `color` 和 `'currentColor'`）；
 * 仅当外观启用描边时附加描边颜色、线宽、虚线及线帽连接样式
 * @param outline 包含闭合轮廓命令 `commands` 与包围点集 `points` 的轮廓结果
 * @param appearance 已解析的宿主路径外观配置
 * @returns 可直接加入场景输出的 `PathPrimitive` 图元对象
 */
export const styledPrimitiveFromOutline = (
  outline: { commands: Array<PathCommand>; points: Array<IRPosition> },
  appearance: CompiledPathAppearance,
): PathPrimitive => {
  const strokeRequested = appearance.strokeEnabled;
  const primitive: PathPrimitive = {
    type: 'path',
    commands: outline.commands,
    fill: appearance.fill ?? appearance.color ?? 'currentColor',
    fillRule: appearance.fillRule,
    fillOpacity: appearance.fillOpacity,
    opacity: appearance.opacity,
    shadow: appearance.shadow,
    blendMode: appearance.blendMode,
  };
  if (strokeRequested) {
    primitive.stroke = appearance.stroke ?? 'currentColor';
    primitive.strokeWidth = appearance.strokeWidth;
    primitive.strokeOpacity = appearance.strokeOpacity;
    primitive.dashPattern = appearance.dashPattern;
    primitive.dashOffset = appearance.dashOffset;
    primitive.lineCap = appearance.lineCap;
    primitive.lineJoin = appearance.lineJoin;
  }

  return primitive;
};
