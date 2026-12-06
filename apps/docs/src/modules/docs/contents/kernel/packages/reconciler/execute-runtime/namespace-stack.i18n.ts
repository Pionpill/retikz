import type { Lang } from '@/i18n';

/** NamespaceStack 类与帧条目契约 Block 图的双语文本 */
export const namespaceStackI18n = {
  zh: {
    stackDesc: '栈式作用域名称表与阶段守卫',
    frameDesc: '单层命名空间帧（根帧或 localNamespace）',
    entryDesc: '单个名称绑定的几何产物与生命周期状态',
  },
  en: {
    stackDesc: 'Scoped name stack and phase guard',
    frameDesc: 'Single namespace frame (root or localNamespace)',
    entryDesc: 'Geometry binding and lifecycle state for one name',
  },
} as const satisfies Record<Lang, Record<string, string>>;
