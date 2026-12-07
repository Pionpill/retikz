import type { Lang } from '@/i18n';

type Pair = readonly [string, string];

type ReactPipelineI18n = Readonly<{
  jsxChildren: Pair;
  irScene: Pair;
  collectInput: Pair;
  collectEvents: Pair;
  providers: Pair;
  sceneRuntime: Pair;
  svgHost: Pair;
  canvasHost: Pair;
  edgeSkipCollect: string;
  edgeEventBypass: string;
}>;

export const reactPipelineI18n: Record<Lang, ReactPipelineI18n> = {
  zh: {
    jsxChildren: ['JSX children', 'Kernel · Sugar · Tier 2'],
    irScene: ['Core IRScene', '直接传入 Layout ir'],
    collectInput: ['convertReactToInputScene()', '同步收集为 InputScene'],
    collectEvents: ['collectHydrationHandlers()', '按 id 提取 on<Event> 回调'],
    providers: ['React Contexts', 'Theme · Renderer · Animation'],
    sceneRuntime: ['Vanilla SceneRuntime', '归一、增量协调与目标提交'],
    svgHost: ['SvgHost（<svg>）', '持有根节点与显示尺寸'],
    canvasHost: ['CanvasHost（<canvas>）', '首帧种子与 CSS 比例'],
    edgeSkipCollect: '跳过收集',
    edgeEventBypass: '事件旁路',
  },
  en: {
    jsxChildren: ['JSX children', 'Kernel · Sugar · Tier 2'],
    irScene: ['Core IRScene', 'Passed via Layout ir'],
    collectInput: ['convertReactToInputScene()', 'Sync collect to InputScene'],
    collectEvents: ['collectHydrationHandlers()', 'Extract on<Event> by id'],
    providers: ['React Contexts', 'Theme · Renderer · Animation'],
    sceneRuntime: ['Vanilla SceneRuntime', 'Normalize, reconcile & commit'],
    svgHost: ['SvgHost (<svg>)', 'Owns root element & size'],
    canvasHost: ['CanvasHost (<canvas>)', 'Seed bitmap & CSS ratio'],
    edgeSkipCollect: 'Skip collect',
    edgeEventBypass: 'Event bypass',
  },
};
