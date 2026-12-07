import type { Lang } from '@/i18n';

export type TexReactLifecycleI18n = Readonly<{
  hookStart: readonly [string, string];
  lookup: readonly [string, string];
  poolEntry: readonly [string, string];
  ready: readonly [string, string];
  error: readonly [string, string];
  edgeShared: string;
  edgeReady: string;
  edgeError: string;
}>;

export const texReactLifecycleI18n: Record<Lang, TexReactLifecycleI18n> = {
  zh: {
    hookStart: ['useLowerTex(options)', '配置变更同步切 loading'],
    lookup: ['getOrCreateEngineEntry()', '忽略已卸载或过期 effect 写回'],
    poolEntry: ['engineEntries 共享池', '按规范化 extensions 复用 / 失败删除'],
    ready: ["status: 'ready'", '独立 createLowerTex + diagnosticRef'],
    error: ["status: 'error'", '同批仅报一次诊断，允许重试'],
    edgeShared: '按 engineKey 共享',
    edgeReady: '就绪且有效',
    edgeError: '初始化失败',
  },
  en: {
    hookStart: ['useLowerTex(options)', 'Syncs back to loading on change'],
    lookup: ['getOrCreateEngineEntry()', 'Drops unmounted or stale effects'],
    poolEntry: ['engineEntries pool', 'Shared by extensions; evicted on fail'],
    ready: ["status: 'ready'", 'Own createLowerTex + diagnosticRef'],
    error: ["status: 'error'", 'Deduped onDiagnostic; retryable'],
    edgeShared: 'share by engineKey',
    edgeReady: 'active & ready',
    edgeError: 'init failed',
  },
};
