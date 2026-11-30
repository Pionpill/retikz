import type { SceneRuntimeSnapshot } from '../scene-frame';

/** 按资源地址读取 renderer-lifetime image cache */
export type CanvasImageResolver = (href: string) => CanvasImageSource | null;

/** Canvas image candidate 的事务式资源引用 */
type CanvasImageStage = Readonly<{
  /** 只读取 candidate 已声明的 image */
  getImage: CanvasImageResolver;
  /** 发布 candidate consumer 集合 */
  commit: () => void;
  /** 恢复旧 consumer 并释放 candidate-only image */
  rollback: () => void;
  /** 成功事务结束后释放旧 consumer */
  dispose: () => void;
}>;

/** Canvas image cache 的读取与释放协议 */
type CanvasImageLoader = Readonly<{
  /** 读取 committed image cache */
  getImage: CanvasImageResolver;
  /** 为 candidate consumer 集合建立事务式资源引用 */
  stage: (hrefs: ReadonlySet<string>) => CanvasImageStage;
  /** 释放 renderer-lifetime image cache */
  dispose: () => void;
}>;

/** 创建 renderer-lifetime image resource cache，并在资源 ready 后请求重绘 */
export const createCanvasImageLoader = (onReady: () => void): CanvasImageLoader => {
  const entries = new Map<string, Readonly<{ image: HTMLImageElement; loaded: () => boolean }>>();
  let active = true;
  let committed = new Set<string>();

  const loadImageIfAbsent = (href: string): void => {
    if (entries.has(href) || typeof Image === 'undefined') return;

    const image = new Image();
    let loaded = false;
    image.onload = () => {
      loaded = true;
      if (active && committed.has(href)) onReady();
    };
    image.onerror = () => undefined;
    entries.set(href, Object.freeze({ image, loaded: () => loaded }));
    image.src = href;
  };

  const getImage: CanvasImageResolver = href => {
    loadImageIfAbsent(href);
    const entry = entries.get(href);
    return entry?.loaded() === true ? entry.image : null;
  };

  const release = (href: string): void => {
    const entry = entries.get(href);
    if (entry === undefined) return;

    entry.image.onload = null;
    entry.image.onerror = null;
    entries.delete(href);
  };

  return Object.freeze({
    getImage,
    stage: hrefs => {
      const created = new Set<string>();
      const requestedBeforeReady = new Set<string>();
      const previous = new Set(committed);

      try {
        for (const href of hrefs) {
          if (!entries.has(href)) created.add(href);
          loadImageIfAbsent(href);
        }
      } catch (cause) {
        for (const href of created) if (!committed.has(href)) release(href);
        throw cause;
      }

      let didCommit = false;
      let didRollback = false;

      return Object.freeze({
        getImage: (href: string) => {
          if (!hrefs.has(href)) return null;

          const image = getImage(href);
          if (image === null && entries.has(href)) requestedBeforeReady.add(href);

          return image;
        },
        commit: () => {
          if (didCommit || didRollback) return;

          didCommit = true;
          committed = new Set(hrefs);
          if (
            active &&
            [...requestedBeforeReady].some(href => committed.has(href) && entries.get(href)?.loaded() === true)
          ) {
            onReady();
          }
        },
        rollback: () => {
          if (didRollback) return;

          didRollback = true;
          if (didCommit) committed = previous;

          for (const href of created) if (!committed.has(href)) release(href);
        },
        dispose: () => {
          if (!didCommit || didRollback) return;
          for (const href of previous) if (!committed.has(href)) release(href);
        },
      });
    },
    dispose: () => {
      if (!active) return;

      active = false;

      for (const { image } of entries.values()) {
        image.onload = null;
        image.onerror = null;
      }

      entries.clear();
      committed.clear();
    },
  });
};

/** 收集当前 Scene 的 image paint 资源地址 */
export const collectCanvasImageHrefs = (snapshot: SceneRuntimeSnapshot): ReadonlySet<string> =>
  new Set(
    snapshot.scene.resources.paints.flatMap(resource => (resource.spec.kind === 'image' ? [resource.spec.href] : [])),
  );
