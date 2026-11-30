import type { FC, Ref } from 'react';
import { useState } from 'react';

import type { LayoutProps } from '../Layout';

/** React 持有宿主元素与 CSS 尺寸，提交后的位图由 Canvas renderer 管理 */
export type CanvasHostProps = Required<Pick<LayoutProps, 'width' | 'height'>> &
  Pick<LayoutProps, 'className' | 'style'> & {
    canvasRef: Ref<HTMLCanvasElement>;
  };

/** 服务端输出首帧画布；挂载后 React 不再修改位图尺寸 */
export const CanvasHost: FC<CanvasHostProps> = props => {
  const { canvasRef, width, height, className, style } = props;
  // 位图属性只提供服务端初值，后续更新由 renderer 管理
  const [seed] = useState(() => ({ width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) }));
  return (
    <canvas
      ref={canvasRef}
      {...seed}
      className={className}
      style={{
        objectFit: 'contain',
        contain: 'size',
        containIntrinsicSize: `${width}px ${height}px`,
        aspectRatio: `${width} / ${height}`,
        ...style,
      }}
    />
  );
};
