import type { IRAnimationTrack, Scene } from '@retikz/core';

import { visitSceneAnimations } from '../_shared';
import { geometryOf } from './context';
import type { ElementHandlers, HydrationHandlers } from './events';
import { RetikzEvent } from './events';

const EVENT_NAMES = new Set<string>(Object.values(RetikzEvent));

const isRetikzEventName = (event: string): event is RetikzEvent => EVENT_NAMES.has(event);

/** 从动画使用处合并 Canvas 事件；同一宿主和事件只安装一次 restart */
export const mergeCanvasAnimationEventHandlers = (
  handlers: HydrationHandlers | undefined,
  visitTracks: (visit: (hostId: string | undefined, tracks: ReadonlyArray<IRAnimationTrack>) => void) => void,
): HydrationHandlers => {
  const triggers = new Map<string, Set<RetikzEvent>>();
  visitTracks((hostId, tracks) => {
    if (hostId === undefined) return;
    for (const { trigger } of tracks) {
      if (typeof trigger !== 'object' || !isRetikzEventName(trigger.onEvent)) continue;
      let events = triggers.get(hostId);
      if (events === undefined) triggers.set(hostId, (events = new Set()));
      events.add(trigger.onEvent);
    }
  });

  const merged = new Map<string, ElementHandlers>(
    Object.entries(handlers ?? {}).map(([id, elementHandlers]) => [id, { ...elementHandlers }]),
  );
  for (const [id, events] of triggers) {
    const target = merged.get(id) ?? {};

    for (const eventName of events) {
      const userHandler = target[eventName];
      target[eventName] = (event, context) => {
        context.animation.restart(id);
        userHandler?.(event, context);
      };
    }

    merged.set(id, target);
  }

  return Object.fromEntries(merged);
};

/** 为普通 Scene 合并用户 handlers 与事件触发的动画 */
export const withCanvasAnimationEventHandlers = (
  scene: Scene,
  handlers: HydrationHandlers | undefined,
): HydrationHandlers =>
  mergeCanvasAnimationEventHandlers(handlers, visit => {
    visitSceneAnimations(scene, (primitive, { hostId }) => {
      if (primitive.animations !== undefined) visit(hostId, primitive.animations);
    });
  });

/** Scene 中含 `visible` trigger 的 id 集合 */
export const collectCanvasVisibleAnimationIds = (scene: Scene): Set<string> => {
  const ids = new Set<string>();
  visitSceneAnimations(scene, (primitive, { hostId }) => {
    if (hostId === undefined || primitive.animations === undefined) return;
    if (primitive.animations.some(track => track.trigger === 'visible')) ids.add(hostId);
  });

  return ids;
};

/** 判断某 id 的 Scene 聚合 bbox 投到 canvas client rect 后是否与 viewport 相交 */
export const isCanvasAnimationIdVisible = (canvas: HTMLCanvasElement, scene: Scene, id: string): boolean => {
  if (typeof window === 'undefined') return false;

  const geometry = geometryOf(scene, id);
  if (!geometry) return false;

  const rect = canvas.getBoundingClientRect();
  const { layout } = scene;
  const scale = Math.min(rect.width / layout.width, rect.height / layout.height);
  if (!Number.isFinite(scale) || scale <= 0) return false;

  const offsetX = (rect.width - layout.width * scale) / 2;
  const offsetY = (rect.height - layout.height * scale) / 2;
  const left = rect.left + offsetX + (geometry.bbox.x - layout.x) * scale;
  const top = rect.top + offsetY + (geometry.bbox.y - layout.y) * scale;
  const right = left + geometry.bbox.width * scale;
  const bottom = top + geometry.bbox.height * scale;
  const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

  return right >= 0 && bottom >= 0 && left <= viewportWidth && top <= viewportHeight;
};
