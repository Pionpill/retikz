import type { Lang } from '@/i18n';

type Pair = readonly [string, string];

type ReactUpdateDispatchI18n = Readonly<{
  trigger: Pair;
  rebuild: Pair;
  batchDiff: Pair;
  targetOnly: Pair;
  incremental: Pair;
  fullReplace: Pair;
  commitOrKeep: Pair;
  edgeHostChanged: string;
  edgeInputChanged: string;
  edgeConfigOnly: string;
  edgePatched: string;
  edgeFallback: string;
}>;

export const reactUpdateDispatchI18n: Record<Lang, ReactUpdateDispatchI18n> = {
  zh: {
    trigger: ['Layout useEffect', '比对宿主、输入与渲染配置'],
    rebuild: ['重建 SceneRuntime', '宿主或 reconciler 变更，释放旧会话'],
    batchDiff: ['buildElementBatch()', 'incremental 且选项等价时比对批次'],
    targetOnly: ['runtime.updateTarget()', '仅刷新事件、动画或画布尺寸'],
    incremental: ['runtime.update(batch)', '增量协调并提交补丁'],
    fullReplace: ['runtime.replace()', 'full、选项变或复杂结构回退全量'],
    commitOrKeep: ['发布新帧 / 失败保旧', '成功更新帧，失败回滚配置'],
    edgeHostChanged: '宿主 / 模式变',
    edgeInputChanged: '输入 / 选项变',
    edgeConfigOnly: '仅渲染配置变',
    edgePatched: '可增量',
    edgeFallback: '回退 / full',
  },
  en: {
    trigger: ['Layout useEffect', 'Compare host, input & renderConfig'],
    rebuild: ['Recreate SceneRuntime', 'Host or reconciler changed; dispose old'],
    batchDiff: ['buildElementBatch()', 'Diff batch when incremental & options match'],
    targetOnly: ['runtime.updateTarget()', 'Refresh events, animation or canvas size'],
    incremental: ['runtime.update(batch)', 'Incremental reconcile & patch commit'],
    fullReplace: ['runtime.replace()', 'Fallback for full, option or root changes'],
    commitOrKeep: ['Publish / keep prior frame', 'Commit frame or roll back config'],
    edgeHostChanged: 'Host / mode',
    edgeInputChanged: 'Input / options',
    edgeConfigOnly: 'Render config',
    edgePatched: 'Patchable',
    edgeFallback: 'Fallback / full',
  },
};
