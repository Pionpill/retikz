import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { vi } from 'vitest';

/** 读取 React 已提交的原生 SVG 内容，而不是 SSR 的空宿主 */
export const renderMountedSvg = (child: ReactNode): string => {
  const container = document.createElement('div');
  const root = createRoot(container);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const measure = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  try {
    act(() => root.render(child));
    return container.innerHTML;
  } finally {
    act(() => root.unmount());
    measure.mockRestore();
    vi.unstubAllGlobals();
  }
};
