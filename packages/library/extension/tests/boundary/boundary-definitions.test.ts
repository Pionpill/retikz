import type { IRBoundary, IRScene, PathPrimitive, ScenePrimitive } from '@retikz/core';
import { resolveCoreProviderDependencies } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import {
  BuiltinExtensionBoundaryName,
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
} from '../../src/boundary';
import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../src/errors';
import { compileTestResult } from '../helpers/compilation';

const firstPath = (primitives: ReadonlyArray<ScenePrimitive>): PathPrimitive | undefined => {
  for (const primitive of primitives) {
    if (primitive.type === 'path') return primitive;
    if (primitive.type === 'group') {
      const hit = firstPath(primitive.children);
      if (hit !== undefined) return hit;
    }
  }
  return undefined;
};

/** 构造一条从带自定义连接面的矩形节点出发指向目标点的连线场景 */
const connectFromNode = (boundary: IRBoundary, target: [number, number], width = 100, height = 60): IRScene => ({
  type: 'scene',
  version: 1,
  children: [
    {
      type: 'node',
      id: 'box',
      position: [0, 0],
      shape: 'rectangle',
      boundary,
      layout: { minimumSize: { width, height } },
    },
    {
      type: 'path',
      children: [
        { type: 'step', kind: 'move', to: { id: 'box' } },
        { type: 'step', kind: 'line', to: target },
      ],
    },
  ],
});

/** 构造一条直接引用节点标准方位锚点的连线场景 */
const connectFromAnchor = (boundary: IRBoundary, anchor: string, width = 100, height = 60): IRScene => ({
  type: 'scene',
  version: 1,
  children: [
    {
      type: 'node',
      id: 'box',
      position: [0, 0],
      shape: 'rectangle',
      boundary,
      layout: { minimumSize: { width, height } },
    },
    {
      type: 'path',
      children: [
        { type: 'step', kind: 'move', to: { id: 'box', anchor } },
        { type: 'step', kind: 'line', to: [200, 0] },
      ],
    },
  ],
});

const startPointOf = (scene: IRScene, boundaries = extensionBoundaryDefinitions): [number, number] => {
  const path = firstPath(compileTestResult(scene, { boundaries }).scene.primitives);
  const first = path?.commands[0];
  if (first === undefined || first.kind !== 'move') throw new Error('Expected leading move command');
  return first.to;
};

describe('扩展可选连接面定义', () => {
  it('未显式注入边界定义时编译失败，显式或通过 provider graph 装配后可正常解析', () => {
    expect(() => compileTestResult(connectFromNode('cardinal', [200, 10]))).toThrow(/Unknown connection surface/i);

    const resolved = resolveCoreProviderDependencies({
      contributions: [
        {
          roots: [{ capability: 'boundary', name: BuiltinExtensionBoundaryName.Cardinal }],
          providers: extensionBoundaryProviders,
        },
      ],
    });
    expect(resolved.boundaries).toEqual([cardinalBoundaryDefinition]);
    expect(startPointOf(connectFromNode('cardinal', [200, 10]), resolved.boundaries)).toEqual([50, 0]);
  });

  it('cardinal 将任意方向连线吸附到四向中点并支持 gap 留白', () => {
    expect(startPointOf(connectFromNode('cardinal', [150, 20]))).toEqual([50, 0]);
    expect(startPointOf(connectFromNode('cardinal', [-150, -20]))).toEqual([-50, 0]);
    expect(startPointOf(connectFromNode('cardinal', [10, -150]))).toEqual([0, -30]);
    expect(startPointOf(connectFromNode('cardinal', [-10, 150]))).toEqual([0, 30]);
    // |dx| === |dy| 平局归水平向
    expect(startPointOf(connectFromNode('cardinal', [100, 100]))).toEqual([50, 0]);
    expect(startPointOf(connectFromNode({ type: 'cardinal', params: { gap: 10 } }, [150, 10]))).toEqual([60, 0]);
    expect(startPointOf(connectFromAnchor({ type: 'cardinal', params: { gap: 10 } }, 'top'))).toEqual([0, -40]);
  });

  it('horizontalPorts 与 verticalPorts 仅吸附主轴双口并支持 bias 偏移', () => {
    expect(startPointOf(connectFromNode('horizontalPorts', [10, 200]))).toEqual([50, 0]);
    expect(startPointOf(connectFromNode('horizontalPorts', [-10, -200]))).toEqual([-50, 0]);
    expect(startPointOf(connectFromNode({ type: 'horizontalPorts', params: { bias: 0.5, gap: 6 } }, [200, 0]))).toEqual(
      [56, 18],
    );
    expect(startPointOf(connectFromAnchor({ type: 'horizontalPorts', params: { bias: -0.5 } }, 'left'))).toEqual([
      -50, -15,
    ]);

    expect(startPointOf(connectFromNode('verticalPorts', [200, 10]))).toEqual([0, 30]);
    expect(startPointOf(connectFromNode('verticalPorts', [-200, -10]))).toEqual([0, -30]);
    expect(startPointOf(connectFromNode({ type: 'verticalPorts', params: { bias: -0.5 } }, [0, 200]))).toEqual([
      -25, 30,
    ]);
    expect(startPointOf(connectFromAnchor({ type: 'verticalPorts', params: { bias: 0.5 } }, 'top'))).toEqual([25, -30]);
  });

  it('compass 吸附到八向罗盘标准方位并支持 gap', () => {
    expect(startPointOf(connectFromNode('compass', [200, 10]))).toEqual([50, 0]);
    expect(startPointOf(connectFromNode('compass', [100, 100]))).toEqual([50, 30]);
    expect(startPointOf(connectFromNode('compass', [-100, -100]))).toEqual([-50, -30]);
    expect(startPointOf(connectFromNode({ type: 'compass', params: { gap: 5 } }, [100, -100]))).toEqual([55, -35]);
    expect(startPointOf(connectFromAnchor('compass', 'bottom-left'))).toEqual([-50, 30]);
  });

  it('capsule 沿短轴半圆封口并支持 fit 与 gap', () => {
    // 100x40 bounds 胶囊：直边水平段半长 30，左右半圆半径 20
    expect(startPointOf(connectFromNode({ type: 'capsule', params: { fit: 'bounds' } }, [200, 0], 100, 40))).toEqual([
      50, 0,
    ]);
    expect(startPointOf(connectFromNode({ type: 'capsule', params: { fit: 'bounds' } }, [0, -200], 100, 40))).toEqual([
      0, -20,
    ]);
    // 右上角锚点落在半径 20 的右半圆 45° 圆弧上：x = 30 + 20 * SQRT1_2 ≈ 44.14, y = -20 * SQRT1_2 ≈ -14.14
    const topRight = startPointOf(
      connectFromAnchor({ type: 'capsule', params: { fit: 'bounds' } }, 'top-right', 100, 40),
    );
    expect(topRight[0]).toBeCloseTo(30 + 20 * Math.SQRT1_2, 1);
    expect(topRight[1]).toBeCloseTo(-20 * Math.SQRT1_2, 1);

    // 纵向胶囊 40x100，上下半圆半径 20
    expect(startPointOf(connectFromNode({ type: 'capsule', params: { fit: 'bounds' } }, [0, 200], 40, 100))).toEqual([
      0, 50,
    ]);
    // tight 包络应大于等于 bounds（包住视觉矩形四角）
    const tightRight = startPointOf(connectFromNode({ type: 'capsule', params: { fit: 'tight' } }, [200, 0], 100, 40));
    expect(tightRight[0]).toBeGreaterThan(50);
  });

  it('roundedRect 按夹紧后的圆角半径计算边界交点与角锚点', () => {
    // radius: 0 退化为精确矩形角
    expect(startPointOf(connectFromAnchor({ type: 'roundedRect', params: { radius: 0 } }, 'top-right'))).toEqual([
      50, -30,
    ]);
    // radius: 10 落在圆角弧上：x = 50 - 10*(1 - SQRT1_2) ≈ 47.07, y = -(30 - 10*(1 - SQRT1_2)) ≈ -27.07
    const corner = startPointOf(connectFromAnchor({ type: 'roundedRect', params: { radius: 10 } }, 'top-right'));
    expect(corner[0]).toBeCloseTo(50 - 10 * (1 - Math.SQRT1_2), 1);
    expect(corner[1]).toBeCloseTo(-(30 - 10 * (1 - Math.SQRT1_2)), 1);

    // 超大半径夹紧到短边半轴（30），45° 射线交点落在角圆弧而非外角点 [50, 30]
    const hit = startPointOf(connectFromNode({ type: 'roundedRect', params: { radius: 999 } }, [100, 100]));
    expect(hit[0]).toBeLessThan(50);
    expect(hit[1]).toBeLessThan(30);
    expect(hit[0]).toBeGreaterThan(20);
  });

  it('sidePorts 按等分槽位与允许边吸附连接点', () => {
    // 右边 3 槽位：y = -15, 0, +15；射向 [100, 28] 应吸附右下槽位 [50, 15]
    expect(
      startPointOf(connectFromNode({ type: 'sidePorts', params: { count: 3, sides: ['left', 'right'] } }, [100, 28])),
    ).toEqual([50, 15]);
    // 射向正上方时因仅允许 left/right，应吸附到最接近方向的上侧端口（x = ±50, y = -15）
    const limitedHit = startPointOf(
      connectFromNode({ type: 'sidePorts', params: { count: 3, sides: ['left', 'right'] } }, [5, -200]),
    );
    expect(limitedHit).toEqual([50, -15]);
  });

  it('paddedRect 按四向独立边距平移连接框并更新锚点', () => {
    const boundary: IRBoundary = {
      type: 'paddedRect',
      params: { top: 10, right: 20, bottom: 0, left: -10 },
    };
    // x 范围 [-40, 70]，y 范围 [-40, 30]
    expect(startPointOf(connectFromAnchor(boundary, 'right'))).toEqual([70, -5]);
    expect(startPointOf(connectFromAnchor(boundary, 'left'))).toEqual([-40, -5]);
    expect(startPointOf(connectFromAnchor(boundary, 'top'))).toEqual([15, -40]);
    expect(startPointOf(connectFromAnchor(boundary, 'bottom'))).toEqual([15, 30]);
  });

  it('center 将任意方向连线与标准方位锚点保持在偏移中心点', () => {
    expect(startPointOf(connectFromNode('center', [200, 120]))).toEqual([0, 0]);
    expect(startPointOf(connectFromNode({ type: 'center', params: { offsetX: 12, offsetY: -8 } }, [-200, 50]))).toEqual(
      [12, -8],
    );
    expect(startPointOf(connectFromAnchor({ type: 'center', params: { offsetX: 12, offsetY: -8 } }, 'right'))).toEqual([
      12, -8,
    ]);
  });

  it('拒绝非法参数键、越界值以及导致非正尺寸的负留白', () => {
    expect(() =>
      compileTestResult(connectFromNode({ type: 'cardinal', params: { unknown: 1 } }, [100, 0]), {
        boundaries: extensionBoundaryDefinitions,
      }),
    ).toThrow(/boundary\.params/);
    expect(() =>
      compileTestResult(connectFromNode({ type: 'horizontalPorts', params: { bias: 2 } }, [100, 0]), {
        boundaries: extensionBoundaryDefinitions,
      }),
    ).toThrow(/boundary\.params/);
    expect(() =>
      compileTestResult(connectFromNode({ type: 'sidePorts', params: { sides: ['left', 'left'] } }, [100, 0]), {
        boundaries: extensionBoundaryDefinitions,
      }),
    ).toThrow(/boundary\.params/);
    expect(() =>
      compileTestResult(connectFromNode({ type: 'roundedRect', params: { radius: -2 } }, [100, 0]), {
        boundaries: extensionBoundaryDefinitions,
      }),
    ).toThrow(/boundary\.params/);

    // 负 gap 导致高 <= 0：definition 直接抛 RetikzExtensionError(GeometryInvalid)，编译层透传诊断
    let directError: unknown;
    try {
      cardinalBoundaryDefinition.resolveRect?.(
        {
          visualRect: { x: 0, y: 0, width: 100, height: 60 },
          computeConnectionEnvelope: () => ({ x: 0, y: 0, width: 100, height: 60 }),
        },
        { gap: -30 },
      );
    } catch (error) {
      directError = error;
    }
    expect(directError).toBeInstanceOf(RetikzExtensionError);
    expect((directError as RetikzExtensionError).code).toBe(RetikzExtensionErrorCode.GeometryInvalid);

    expect(() =>
      compileTestResult(connectFromNode({ type: 'cardinal', params: { gap: -30 } }, [100, 0]), {
        boundaries: extensionBoundaryDefinitions,
      }),
    ).toThrow(/cardinal.*non-positive/i);

    let paddedError: unknown;
    try {
      paddedRectBoundaryDefinition.resolveRect?.(
        {
          visualRect: { x: 0, y: 0, width: 100, height: 60 },
          computeConnectionEnvelope: () => ({ x: 0, y: 0, width: 100, height: 60 }),
        },
        { top: -40, bottom: -20, left: 0, right: 0 },
      );
    } catch (error) {
      paddedError = error;
    }
    expect(paddedError).toBeInstanceOf(RetikzExtensionError);
    expect((paddedError as RetikzExtensionError).code).toBe(RetikzExtensionErrorCode.GeometryInvalid);
  });

  it('旋转节点下保留 rotate 并在局部坐标系计算端口、圆角与非对称边距', () => {
    const rotatedBox = { x: 0, y: 0, width: 100, height: 60, rotate: Math.PI / 2 };
    const expanded = cardinalBoundaryDefinition.resolveRect?.(
      { visualRect: rotatedBox, computeConnectionEnvelope: () => rotatedBox },
      { gap: 10 },
    );
    expect(expanded?.rotate).toBe(Math.PI / 2);
    expect(expanded?.width).toBe(120);
    expect(expanded?.height).toBe(80);

    // 旋转 90° 后局部 +x 指向世界 +y（0, +50），局部 -x 指向世界 -y（0, -50）
    const horizontalHit = horizontalPortsBoundaryDefinition.computeBoundaryPoint(rotatedBox, [0, 200], {
      gap: 0,
      bias: 0,
    });
    expect(horizontalHit[0]).toBeCloseTo(0, 5);
    expect(horizontalHit[1]).toBeCloseTo(50, 5);

    const roundedCorner = roundedRectBoundaryDefinition.resolveAnchor?.(rotatedBox, 'top-right', {
      radius: 10,
      gap: 0,
    });
    const inset = 10 * (1 - Math.SQRT1_2);
    expect(roundedCorner?.[0]).toBeCloseTo(30 - inset, 5);
    expect(roundedCorner?.[1]).toBeCloseTo(50 - inset, 5);

    // paddedRect 局部右扩 20 旋转 90° 后中心向世界 +y 平移 10
    const paddedRotated = paddedRectBoundaryDefinition.resolveRect?.(
      { visualRect: rotatedBox, computeConnectionEnvelope: () => rotatedBox },
      { top: 0, right: 20, bottom: 0, left: 0 },
    );
    expect(paddedRotated?.rotate).toBe(Math.PI / 2);
    expect(paddedRotated?.x).toBeCloseTo(0, 5);
    expect(paddedRotated?.y).toBeCloseTo(10, 5);

    // sidePorts.resolveAnchor 仅在允许边返回锚点
    expect(
      sidePortsBoundaryDefinition.resolveAnchor?.({ x: 0, y: 0, width: 100, height: 60 }, 'left', {
        count: 3,
        sides: ['left', 'right'],
        gap: 0,
      }),
    ).toEqual([-50, 0]);
    expect(
      sidePortsBoundaryDefinition.resolveAnchor?.({ x: 0, y: 0, width: 100, height: 60 }, 'top', {
        count: 3,
        sides: ['left', 'right'],
        gap: 0,
      }),
    ).toBeUndefined();
  });

  it('每个静态 provider 返回精确的 Definition 实例', () => {
    const pairs = [
      [cardinalBoundaryProvider, cardinalBoundaryDefinition],
      [horizontalPortsBoundaryProvider, horizontalPortsBoundaryDefinition],
      [verticalPortsBoundaryProvider, verticalPortsBoundaryDefinition],
      [compassBoundaryProvider, compassBoundaryDefinition],
      [capsuleBoundaryProvider, capsuleBoundaryDefinition],
      [roundedRectBoundaryProvider, roundedRectBoundaryDefinition],
      [sidePortsBoundaryProvider, sidePortsBoundaryDefinition],
      [paddedRectBoundaryProvider, paddedRectBoundaryDefinition],
      [centerBoundaryProvider, centerBoundaryDefinition],
    ] as const;

    for (const [provider, definition] of pairs) {
      expect(provider.key).toEqual({ capability: 'boundary', name: definition.name });
      expect(provider.makeDefinition([])).toBe(definition);
    }
  });
});
