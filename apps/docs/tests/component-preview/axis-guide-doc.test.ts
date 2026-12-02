// @vitest-environment jsdom
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';

import { mountedMarkup } from '../../../../packages/kernel/react/tests/helpers/mounted-markup';
import AxisCoordinateBasicsDemo from '../../src/modules/docs/contents/viz/plot/guide/axis/axis-coordinate-basics';

type ViewBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

const renderedCartesianGeometry = (): { pathYCoordinates: Array<number>; viewBox: ViewBox } => {
  const markup = mountedMarkup(createElement(AxisCoordinateBasicsDemo));
  const viewBoxMatch =
    new DOMParser().parseFromString(markup, 'text/html').querySelector('svg')?.getAttribute('viewBox') ?? null;
  const pathMatch =
    new DOMParser()
      .parseFromString(markup, 'text/html')
      .querySelector('path[stroke="#2563eb"][stroke-width="2"]')
      ?.getAttribute('d') ?? null;

  if (viewBoxMatch === null) throw new Error('Expected the axis demo SVG viewBox');
  if (pathMatch === null) throw new Error('Expected the axis demo line path');

  const [x, y, width, height] = viewBoxMatch.split(' ').map(Number);
  const pathYCoordinates = Array.from(pathMatch.matchAll(/[ML] [\d.-]+ ([\d.-]+)/g), match => Number(match[1]));

  return { pathYCoordinates, viewBox: { x, y, width, height } };
};

describe('坐标轴文档示例', () => {
  it('笛卡尔折线的尖角完整落在 SVG 取景范围内', () => {
    const { pathYCoordinates, viewBox } = renderedCartesianGeometry();
    const halfStrokeWidth = 1;

    expect(Math.min(...pathYCoordinates) - halfStrokeWidth).toBeGreaterThanOrEqual(viewBox.y);
    expect(Math.max(...pathYCoordinates) + halfStrokeWidth).toBeLessThanOrEqual(viewBox.y + viewBox.height);
  });
});
