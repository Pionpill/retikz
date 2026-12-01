import type { Scene } from '@retikz/core';

import * as canvas from '..';
import type { HitPoint, HitTestOptions } from '..';

let fallbackContext: CanvasRenderingContext2D | null | undefined;

/** 在浏览器中点测 Scene；未指定 context 时懒建并复用离屏画布 */
export const hitTest = (scene: Scene, point: HitPoint, options?: Partial<HitTestOptions>): string | null => {
  if (!options?.context2d && fallbackContext === undefined) {
    fallbackContext = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  }
  const context2d = options?.context2d ?? fallbackContext;
  return context2d ? canvas.hitTest(scene, point, { ...options, context2d }) : null;
};
