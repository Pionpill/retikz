/* @retikz/render/hydration 公开 API：renderer 无关的事件绑定 runtime */
export {
  collectCanvasVisibleAnimationIds,
  isCanvasAnimationIdVisible,
  withCanvasAnimationEventHandlers,
} from './canvas-animation-triggers';
export * from './context';
export * from './controller';
export * from './events';
export * from './locate-svg';
