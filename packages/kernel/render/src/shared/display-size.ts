/** 补齐宿主的默认数值尺寸；省略一轴时保留场景的固有宽高比 */
export const computeDisplaySize = (
  layout: Readonly<{ width: number; height: number }>,
  width?: number,
  height?: number,
): { width: number; height: number } => {
  const intrinsicWidth = layout.width > 0 ? layout.width : 1;
  const intrinsicHeight = layout.height > 0 ? layout.height : 1;
  return {
    width: width ?? (height === undefined ? intrinsicWidth : (height * intrinsicWidth) / intrinsicHeight),
    height: height ?? (width === undefined ? intrinsicHeight : (width * intrinsicHeight) / intrinsicWidth),
  };
};
