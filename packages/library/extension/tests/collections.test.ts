import { describe, expect, it } from 'vitest';

import {
  barArrowDefinition,
  barArrowProvider,
  crowFootArrowDefinition,
  crowFootArrowProvider,
  diamondArrowDefinition,
  diamondArrowProvider,
  kiteArrowDefinition,
  kiteArrowProvider,
  openDiamondArrowDefinition,
  openDiamondArrowProvider,
  openKiteArrowDefinition,
  openKiteArrowProvider,
  openSquareArrowDefinition,
  openSquareArrowProvider,
  squareArrowDefinition,
  squareArrowProvider,
  extensionArrowDefinitions,
  extensionArrowProviders,
  straightBarbArrowDefinition,
  straightBarbArrowProvider,
} from '../src/arrow';
import {
  capsuleBoundaryDefinition,
  capsuleBoundaryProvider,
  cardinalBoundaryDefinition,
  cardinalBoundaryProvider,
  centerBoundaryDefinition,
  centerBoundaryProvider,
  compassBoundaryDefinition,
  compassBoundaryProvider,
  extensionBoundaryDefinitions,
  extensionBoundaryProviders,
  horizontalPortsBoundaryDefinition,
  horizontalPortsBoundaryProvider,
  paddedRectBoundaryDefinition,
  paddedRectBoundaryProvider,
  roundedRectBoundaryDefinition,
  roundedRectBoundaryProvider,
  sidePortsBoundaryDefinition,
  sidePortsBoundaryProvider,
  verticalPortsBoundaryDefinition,
  verticalPortsBoundaryProvider,
} from '../src/boundary';
import {
  circleClipDefinition,
  circleClipProvider,
  compoundClipDefinition,
  compoundClipProvider,
  ellipseClipDefinition,
  ellipseClipProvider,
  pathClipDefinition,
  pathClipProvider,
  polygonClipDefinition,
  polygonClipProvider,
  extensionClipDefinitions,
  extensionClipProviders,
} from '../src/clip';
import {
  asteriskMarkDefinition,
  asteriskMarkProvider,
  breakMarkDefinition,
  breakMarkProvider,
  bullseyeMarkDefinition,
  bullseyeMarkProvider,
  chevronsMarkDefinition,
  chevronsMarkProvider,
  dashMarkDefinition,
  dashMarkProvider,
  extensionMarkDefinitions,
  extensionMarkProviders,
  halfCircleMarkDefinition,
  halfCircleMarkProvider,
  openPentagonMarkDefinition,
  openPentagonMarkProvider,
  openStarMarkDefinition,
  openStarMarkProvider,
  openTriangleMarkDefinition,
  openTriangleMarkProvider,
  oplusMarkDefinition,
  oplusMarkProvider,
  otimesMarkDefinition,
  otimesMarkProvider,
  pentagonMarkDefinition,
  pentagonMarkProvider,
  ticksMarkDefinition,
  ticksMarkProvider,
  triangleMarkDefinition,
  triangleMarkProvider,
} from '../src/mark';
import {
  contourShapeDefinition,
  contourShapeProvider,
  crossShapeDefinition,
  crossShapeProvider,
  cylinderShapeDefinition,
  cylinderShapeProvider,
  ellipticCapsuleShapeDefinition,
  ellipticCapsuleShapeProvider,
  hexagonShapeDefinition,
  hexagonShapeProvider,
  parallelogramShapeDefinition,
  parallelogramShapeProvider,
  sectorShapeDefinition,
  sectorShapeProvider,
  extensionShapeDefinitions,
  extensionShapeProviders,
  starShapeDefinition,
  starShapeProvider,
  trapezoidShapeDefinition,
  trapezoidShapeProvider,
} from '../src/node-shape';
import {
  bricksPatternDefinition,
  bricksPatternProvider,
  checkerboardPatternDefinition,
  checkerboardPatternProvider,
  chevronPatternDefinition,
  chevronPatternProvider,
  crossesPatternDefinition,
  crossesPatternProvider,
  extensionPatternDefinitions,
  extensionPatternProviders,
  honeycombPatternDefinition,
  honeycombPatternProvider,
  staggeredDotsPatternDefinition,
  staggeredDotsPatternProvider,
  starsPatternDefinition,
  starsPatternProvider,
  trianglesPatternDefinition,
  trianglesPatternProvider,
  wavesPatternDefinition,
  wavesPatternProvider,
} from '../src/pattern';

describe('扩展扩展集合', () => {
  it('对所有扩展形状定义和提供者进行分组', () => {
    expect(extensionShapeDefinitions).toEqual([
      contourShapeDefinition,
      crossShapeDefinition,
      sectorShapeDefinition,
      starShapeDefinition,
      trapezoidShapeDefinition,
      parallelogramShapeDefinition,
      hexagonShapeDefinition,
      cylinderShapeDefinition,
      ellipticCapsuleShapeDefinition,
    ]);
    expect(extensionShapeProviders).toEqual([
      contourShapeProvider,
      crossShapeProvider,
      sectorShapeProvider,
      starShapeProvider,
      trapezoidShapeProvider,
      parallelogramShapeProvider,
      hexagonShapeProvider,
      cylinderShapeProvider,
      ellipticCapsuleShapeProvider,
    ]);
  });

  it('对所有扩展箭头定义和提供者进行分组', () => {
    expect(extensionArrowDefinitions).toEqual([
      diamondArrowDefinition,
      openDiamondArrowDefinition,
      barArrowDefinition,
      crowFootArrowDefinition,
      straightBarbArrowDefinition,
      kiteArrowDefinition,
      openKiteArrowDefinition,
      squareArrowDefinition,
      openSquareArrowDefinition,
    ]);
    expect(extensionArrowProviders).toEqual([
      diamondArrowProvider,
      openDiamondArrowProvider,
      barArrowProvider,
      crowFootArrowProvider,
      straightBarbArrowProvider,
      kiteArrowProvider,
      openKiteArrowProvider,
      squareArrowProvider,
      openSquareArrowProvider,
    ]);
  });

  it('对所有扩展裁剪定义和提供者进行分组', () => {
    expect(extensionClipDefinitions).toEqual([
      circleClipDefinition,
      ellipseClipDefinition,
      polygonClipDefinition,
      pathClipDefinition,
      compoundClipDefinition,
    ]);
    expect(extensionClipProviders).toEqual([
      circleClipProvider,
      ellipseClipProvider,
      polygonClipProvider,
      pathClipProvider,
      compoundClipProvider,
    ]);
  });

  it('对所有扩展连接面、标记与图案定义和提供者进行分组', () => {
    expect(extensionBoundaryDefinitions).toEqual([
      cardinalBoundaryDefinition,
      horizontalPortsBoundaryDefinition,
      verticalPortsBoundaryDefinition,
      compassBoundaryDefinition,
      capsuleBoundaryDefinition,
      roundedRectBoundaryDefinition,
      sidePortsBoundaryDefinition,
      paddedRectBoundaryDefinition,
      centerBoundaryDefinition,
    ]);
    expect(extensionBoundaryProviders).toEqual([
      cardinalBoundaryProvider,
      horizontalPortsBoundaryProvider,
      verticalPortsBoundaryProvider,
      compassBoundaryProvider,
      capsuleBoundaryProvider,
      roundedRectBoundaryProvider,
      sidePortsBoundaryProvider,
      paddedRectBoundaryProvider,
      centerBoundaryProvider,
    ]);

    expect(extensionMarkDefinitions).toEqual([
      oplusMarkDefinition,
      otimesMarkDefinition,
      asteriskMarkDefinition,
      dashMarkDefinition,
      openStarMarkDefinition,
      ticksMarkDefinition,
      chevronsMarkDefinition,
      triangleMarkDefinition,
      openTriangleMarkDefinition,
      pentagonMarkDefinition,
      openPentagonMarkDefinition,
      halfCircleMarkDefinition,
      bullseyeMarkDefinition,
      breakMarkDefinition,
    ]);
    expect(extensionMarkProviders).toEqual([
      oplusMarkProvider,
      otimesMarkProvider,
      asteriskMarkProvider,
      dashMarkProvider,
      openStarMarkProvider,
      ticksMarkProvider,
      chevronsMarkProvider,
      triangleMarkProvider,
      openTriangleMarkProvider,
      pentagonMarkProvider,
      openPentagonMarkProvider,
      halfCircleMarkProvider,
      bullseyeMarkProvider,
      breakMarkProvider,
    ]);

    expect(extensionPatternDefinitions).toEqual([
      checkerboardPatternDefinition,
      bricksPatternDefinition,
      staggeredDotsPatternDefinition,
      starsPatternDefinition,
      honeycombPatternDefinition,
      wavesPatternDefinition,
      chevronPatternDefinition,
      trianglesPatternDefinition,
      crossesPatternDefinition,
    ]);
    expect(extensionPatternProviders).toEqual([
      checkerboardPatternProvider,
      bricksPatternProvider,
      staggeredDotsPatternProvider,
      starsPatternProvider,
      honeycombPatternProvider,
      wavesPatternProvider,
      chevronPatternProvider,
      trianglesPatternProvider,
      crossesPatternProvider,
    ]);
  });

  it('使每个提供者与其 Definition 配对', () => {
    const pairs = [
      [extensionShapeProviders, extensionShapeDefinitions],
      [extensionArrowProviders, extensionArrowDefinitions],
      [extensionBoundaryProviders, extensionBoundaryDefinitions],
      [extensionMarkProviders, extensionMarkDefinitions],
      [extensionPatternProviders, extensionPatternDefinitions],
    ] as const;

    for (const [providers, definitions] of pairs) {
      expect(providers).toHaveLength(definitions.length);

      providers.forEach((provider, index) => {
        expect(provider.makeDefinition([])).toBe(definitions[index]);
      });
    }

    expect(extensionClipProviders).toHaveLength(extensionClipDefinitions.length);

    extensionClipProviders.forEach((provider, index) => {
      expect(provider.makeDefinition([])).toBe(extensionClipDefinitions[index]);
    });
  });
});
