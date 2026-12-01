import * as canvas from '@retikz/render/canvas';
import * as canvasDom from '@retikz/render/canvas-dom';
import { describe, expect, it } from 'vitest';

import * as animation from '../src/animation';
import * as hydration from '../src/hydration';
import * as svg from '../src/svg';

describe('Render 公开子入口', () => {
  it('提供帧物化与事件接线入口，不暴露局部组装助手', () => {
    expect(canvas).not.toHaveProperty('renderToCanvas');
    expect(canvas).not.toHaveProperty('renderSceneToImage');
    expect(canvasDom).toHaveProperty('renderToCanvas');
    expect(svg).toHaveProperty('buildSvgDocument');
    expect(svg).toHaveProperty('buildArrowMarker');
    expect(hydration).toHaveProperty('withCanvasAnimationEventHandlers');
    expect(animation).not.toHaveProperty('primHasStroke');
    expect(hydration).not.toHaveProperty('collectCanvasAnimationEventTriggers');
  });
});
