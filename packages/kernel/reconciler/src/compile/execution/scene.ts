import type { AnyCompositeDefinition, CompileWarning, IRScene, Scene, CompositeArtifactOf } from '@retikz/core';
import { calculateLayoutFromBounds, resolveAnimations, viewBoxToLayout } from '@retikz/core';

import { RetikzReconcilerError, RetikzReconcilerErrorCode } from '../../error';
import type { CompileProvenanceTracker, CompileSceneProvenance } from '../provenance';
import type { CompileRuntime } from '../runtime';
import { orderCompileWarnings } from '../shared';
import type { SceneCompilationSnapshot } from '../types';
import type { SubtreeCompilation } from './subtree';
import { assembleCompileSubtree, CompileElementExecutor } from './subtree';

/** Scene 自动边界的默认留白 */
const DEFAULT_LAYOUT_PADDING = 10;

/** 将已完成的元素贡献与本批资源、来源及诊断合并为快照，不执行元素编译 */
export const finalizeSceneCompilation = <TComposite extends AnyCompositeDefinition>(
  root: IRScene,
  runtime: CompileRuntime,
  subtree: Pick<SubtreeCompilation, 'primitives' | 'visualBounds' | 'artifacts'>,
  capture?: (scene: Scene, tracker: CompileProvenanceTracker) => CompileSceneProvenance | undefined,
): SceneCompilationSnapshot<TComposite> => {
  const { paintRegistry, clipRegistry, diagnosticCollector } = runtime.state.workspace;
  const primitives = subtree.primitives;
  const resources = { paints: paintRegistry.getResources(), clips: clipRegistry.getResources() };
  const round = runtime.context.layout.round;
  const { padding = DEFAULT_LAYOUT_PADDING } = runtime.context;
  if (!Number.isFinite(padding) || padding < 0) {
    throw new RetikzReconcilerError(
      RetikzReconcilerErrorCode.Contract,
      `CompileOptions.padding '${padding}' must be a non-negative finite number`,
    );
  }

  const diagnostics: Array<CompileWarning> = [...diagnosticCollector.warnings];
  const animations = resolveAnimations(root.animations, {
    target: 'root',
    irPath: [],
    onWarn: warning => {
      diagnostics.push(warning);
    },
  });
  const scene: Scene = {
    primitives,
    layout:
      root.viewBox === undefined
        ? calculateLayoutFromBounds(subtree.visualBounds, padding, round)
        : viewBoxToLayout(root.viewBox, round),
    resources,
    animations: animations ?? [],
  };
  const tracker = runtime.state.execution.provenanceTracker;
  const provenance = tracker && (capture ? capture(scene, tracker) : tracker.captureScene(primitives));

  return Object.freeze({
    result: Object.freeze({
      scene,
      // 产物归属由注册定义保证，在聚合输出边界恢复调用方的精确产物类型
      artifacts: Object.freeze([...subtree.artifacts]) as ReadonlyArray<CompositeArtifactOf<TComposite>>,
    }),
    diagnostics: Object.freeze(orderCompileWarnings(diagnostics)),
    ...(provenance === undefined ? {} : { provenance }),
  });
};

/** 非增量 Scene 的完整遍历与快照组装，不保留跨批计算状态 */
export const compileScene = <TComposite extends AnyCompositeDefinition>(
  root: IRScene,
  runtime: CompileRuntime,
): SceneCompilationSnapshot<TComposite> => {
  const executor = new CompileElementExecutor(root.children, runtime, {
    skipRootGeometries: true,
    compileSubtree: assembleCompileSubtree,
  });
  return finalizeSceneCompilation<TComposite>(root, runtime, executor.finishDrawing(executor.compileRootChildren()));
};
