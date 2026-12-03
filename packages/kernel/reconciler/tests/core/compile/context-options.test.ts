import { describe, expect, it } from 'vitest';

import type { IRScene } from '../../../../core/src';
import { createSharedCompileContext } from '../../../src/compile';
import type { CompileOptions } from '../../../src/compile';
import { RetikzReconcilerError } from '../../../src/error';
import { compileTestResult } from '../../helpers/compilation';

describe('编译配置数值边界', () => {
  it('Scene 留白只扩展自动边界，显式 viewBox 不受影响', () => {
    const scene: IRScene = {
      type: 'scene',
      version: 1,
      children: [{ type: 'node', position: [0, 0] }],
    };
    const unpadded = compileTestResult(scene, { padding: 0 }).scene;
    const padded = compileTestResult(scene, { padding: 7 }).scene;
    expect(padded.primitives).toEqual(unpadded.primitives);
    expect(padded.layout.width).toBeCloseTo(unpadded.layout.width + 14);
    expect(padded.layout.height).toBeCloseTo(unpadded.layout.height + 14);
    expect(compileTestResult(scene).scene.layout.width).toBeCloseTo(unpadded.layout.width + 20);
    const fixed: IRScene = { ...scene, viewBox: { x: 0, y: 0, width: 100, height: 80 } };
    expect(compileTestResult(fixed, { padding: 7 }).scene.layout).toEqual(
      compileTestResult(fixed, { padding: 0 }).scene.layout,
    );
    expect(() => compileTestResult(fixed, { padding: -1 })).toThrow(RetikzReconcilerError);
  });

  const invalidOptions: Array<CompileOptions> = [
    { padding: -1 },
    { padding: NaN },
    { padding: Infinity },
    { nodeDistance: NaN },
    { nodeDistance: -Infinity },
    { precision: -1 },
    { precision: 0.5 },
    { precision: NaN },
    { precision: Infinity },
    { precision: 309 },
    { maxCompositeDepth: -1 },
    { maxCompositeDepth: 0.5 },
    { maxCompositeDepth: NaN },
    { maxCompositeDepth: Infinity },
    { maxCompositeDepth: Number.MAX_SAFE_INTEGER + 1 },
  ];

  it.each(invalidOptions)('空场景也拒绝非法配置 %j', options => {
    expect(() => compileTestResult({ type: 'scene', version: 1, children: [] }, options)).toThrow(
      RetikzReconcilerError,
    );
  });

  it('接受零边界并保留负相对距离', () => {
    const shared = createSharedCompileContext({ precision: 0, nodeDistance: -12, maxCompositeDepth: 0 });
    expect(shared.layout.round(1.6)).toBe(2);
    expect(shared.layout.nodeDistance).toBe(-12);
    expect(shared.limits.maxCompositeDepth).toBe(0);
  });

  it('精度倍率的有限边界仍可舍入小坐标', () => {
    const shared = createSharedCompileContext({ precision: 308 });
    expect(shared.layout.round(0.1)).toBeCloseTo(0.1);
  });
});
