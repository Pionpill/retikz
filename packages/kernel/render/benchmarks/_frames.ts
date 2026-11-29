import type { IRScene, ScenePrimitive } from '@retikz/core';
import { SceneReconciler } from '@retikz/reconciler';
import type { ReconcilerResult } from '@retikz/reconciler';
import { expect } from 'vitest';

/** 只在计时外准备真实、带来源拓扑的提交候选 */
export const compileFrame = (ir: IRScene) => {
  const session = new SceneReconciler(
    {
      measureText: (text, font) => ({
        width: (text.length * font.size) / 2,
        height: font.size,
        ascent: font.size * 0.8,
        descent: font.size * 0.2,
      }),
    },
    { captureProvenance: true },
  );
  try {
    const frame = session.mount(ir);
    expect(frame.compilation.diagnostics).toEqual([]);
    return frame;
  } finally {
    session.dispose();
  }
};

/** 独立 Scene 对象避免跨样本命中 Scene 内容缓存；借用不可变几何和来源 */
export const freshFrame = (frame: ReconcilerResult, revision: number): ReconcilerResult => {
  const { compilation } = frame;
  return {
    revision,
    compilation: { ...compilation, result: { ...compilation.result, scene: { ...compilation.result.scene } } },
  };
};

/** 按实际 Scene 记录叶图元、路径指令和资源数量 */
export const frameCounts = ({ compilation }: ReconcilerResult) => {
  const { scene } = compilation.result;
  let leaves = 0,
    commands = 0;
  const visit = (primitive: ScenePrimitive) => {
    if (primitive.type === 'group') {
      primitive.children.forEach(visit);
      return;
    }
    leaves++;
    if (primitive.type === 'path') commands += primitive.commands.length;
  };
  scene.primitives.forEach(visit);
  return { leaves, commands, resources: scene.resources.paints.length + scene.resources.clips.length };
};
