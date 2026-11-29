import type { IRAnimationTrack, Scene, SceneContentVisitContext, ScenePrimitive, SceneResource } from '@retikz/core';
import { visitSceneContent } from '@retikz/core';

import { RetikzRenderError, RetikzRenderErrorCode } from '../error';

/** 内部 Runtime 持有的稳定场景内容，生命周期内不允许修改 */
type PreparedSceneContent = {
  /** 按资源 id 查询当前快照资源 */
  resourceMap: ReadonlyMap<string, SceneResource>;
  /** 含动画的图元使用处，共享资源按宿主分别保存 */
  animations: Array<{ primitive: ScenePrimitive; context: SceneContentVisitContext }>;
  /** 按普通图元归集自身及所用资源的轨道，共享资源按使用处登记 */
  tracksByPrimitive: Map<ScenePrimitive, Array<IRAnimationTrack>>;
};

/** 仅保存显式接收的 Runtime 快照或私有副本；普通可变 Scene 不进入此缓存 */
const runtimeContentCache = new WeakMap<Scene, PreparedSceneContent>();

/** 取得 Core 遍历时建立的资源索引，将内容错误归属到渲染器 */
const readSceneResources = (
  scene: Scene,
  visit?: (primitive: ScenePrimitive, context: SceneContentVisitContext) => void,
): ReadonlyMap<string, SceneResource> => {
  try {
    return visitSceneContent(scene, visit);
  } catch (cause) {
    throw new RetikzRenderError(
      RetikzRenderErrorCode.SceneTopologyInvalid,
      `Invalid Scene resource content: ${cause instanceof Error ? cause.message : String(cause)}`,
      { cause },
    );
  }
};

/** ⚡仅对稳定 Scene 建索引，在资源遍历中同时记录动画使用处与所属图元 */
const preparedSceneContent = (scene: Scene): PreparedSceneContent => {
  const cached = runtimeContentCache.get(scene);
  if (cached !== undefined) return cached;
  const animations: PreparedSceneContent['animations'] = [];
  const tracksByPrimitive: PreparedSceneContent['tracksByPrimitive'] = new Map();
  let owner: ScenePrimitive;
  const resourceMap = readSceneResources(scene, (primitive, context) => {
    // Core 先访问普通图元，再访问该图元使用的 marker / pattern 内容
    if (!context.isResourceContent) owner = primitive;
    if (primitive.animations === undefined) return;
    animations.push({ primitive, context });
    if (primitive.animations.length === 0) return;
    const tracks = tracksByPrimitive.get(owner);
    if (tracks === undefined) tracksByPrimitive.set(owner, [...primitive.animations]);
    else tracks.push(...primitive.animations);
  });
  const content = { resourceMap, animations, tracksByPrimitive };
  runtimeContentCache.set(scene, content);
  return content;
};

/** 准备 Runtime 借用的稳定场景或私有副本 */
export const prepareRuntimeSceneContent = (scene: Scene): Scene => {
  preparedSceneContent(scene);
  return scene;
};

/** 同一稳定 Scene 跨提交复用图元动画索引 */
export const readOccurrenceAnimationIndex = (scene: Scene): ReadonlyMap<ScenePrimitive, Array<IRAnimationTrack>> =>
  preparedSceneContent(scene).tracksByPrimitive;

/** 访问动画使用处，Runtime 内容复用已校验的归属，直接 Scene 保持实时读取 */
export const visitSceneAnimations = (
  scene: Scene,
  visit: (primitive: ScenePrimitive, context: SceneContentVisitContext) => void,
): void => {
  const content = runtimeContentCache.get(scene);
  if (content === undefined) {
    visitSceneContent(scene, (primitive, context) => {
      if (primitive.animations !== undefined) visit(primitive, context);
    });
    return;
  }
  for (const entry of content.animations) visit(entry.primitive, entry.context);
};

/** 取得当前场景的有效资源索引，普通可变输入每次重新检查 */
export const resolveSceneResourceMap = (scene: Scene): ReadonlyMap<string, SceneResource> => {
  return runtimeContentCache.get(scene)?.resourceMap ?? readSceneResources(scene);
};

/** 递归统计 Scene primitive occurrence，Group 本身与每个 child 都计一次 */
export const countScenePrimitiveOccurrences = (primitives: ReadonlyArray<ScenePrimitive>): number => {
  let count = 0;

  const visit = (primitive: ScenePrimitive): void => {
    count += 1;
    if (primitive.type === 'group') {
      for (const child of primitive.children) visit(child);
    }
  };

  for (const primitive of primitives) visit(primitive);

  return count;
};
