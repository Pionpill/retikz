import type { ClipDefinition, ClipRegistry, IRClip, SceneClipPath } from '@retikz/core';
import { jsonStructuralEquals } from '@retikz/foundation';

/** 单次工作区内的裁剪降解结果及其复用依据 */
type ClipCacheEntry = {
  /** 借用的只读解析参数，用于区分 JSON 文本相同但值不同的数值（如 -0 与 +0） */
  params: IRClip;
  /** 成功生成的路径 */
  path: SceneClipPath;
  /** 真正登记后才保存的资源身份 */
  id?: string;
};

/** 在固定定义环境及遍历预算的工作区内复用裁剪，不跨计算保存状态 */
export const createWorkspaceClipRegistry = (registry: ClipRegistry): ClipRegistry => {
  const entries = new Map<ClipDefinition, Map<string, ClipCacheEntry>>();
  const paths = new WeakMap<SceneClipPath, ClipCacheEntry>();

  const lower: ClipRegistry['lower'] = clip => {
    let key: string;
    try {
      key = JSON.stringify([clip.spec, clip.params]);
    } catch {
      // 循环声明交由 Core 原有遍历守卫报告，不缓存失败
      return registry.lower(clip);
    }
    let definitions = entries.get(clip.definition);
    if (!definitions) {
      definitions = new Map();
      entries.set(clip.definition, definitions);
    }
    const cached = definitions.get(key);
    if (cached && jsonStructuralEquals(cached.params, clip.params)) {
      return cached.path;
    }
    const path = registry.lower(clip);
    const entry: ClipCacheEntry = { params: clip.params, path };
    definitions.set(key, entry);
    paths.set(path, entry);
    return path;
  };

  const registerEntry = (cached: ClipCacheEntry): string => {
    if (cached.id === undefined) cached.id = registry.registerPath(cached.path);
    else registry.importResource({ kind: 'clip', id: cached.id, path: cached.path });
    return cached.id;
  };

  const registerPath: ClipRegistry['registerPath'] = path => {
    const cached = paths.get(path);
    return cached ? registerEntry(cached) : registry.registerPath(path);
  };

  return {
    lower,
    register: clip => registerPath(lower(clip)),
    registerPath,
    importResource: registry.importResource,
    getResources: registry.getResources,
  };
};
