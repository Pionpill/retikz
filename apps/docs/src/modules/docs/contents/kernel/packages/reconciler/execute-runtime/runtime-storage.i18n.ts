/** 运行环境图的中英文标签 */
export const runtimeStorageI18n = {
  zh: {
    ctxGroup: '只读上下文（context）',
    shared: ['跨次共享配置与宿主', 'SharedCompileContext'],
    executionCtx: ['本次场景输入与文本缓存', 'ExecutionCompileContext + text cache'],
    root: ['本次根编译', 'CompileRuntime'],
    stateGroup: '可变状态（state）',
    execState: ['名称栈、变换与来源', 'state.execution'],
    workspace: ['连接面缓存、资源与诊断', 'state.workspace'],
    composite: ['测量缓存与试算凭证', 'state.composite'],
  },
  en: {
    ctxGroup: 'Read-only context',
    shared: ['Shared config & host', 'SharedCompileContext'],
    executionCtx: ['Scene inputs & text cache', 'ExecutionCompileContext + text cache'],
    root: ['One root compilation', 'CompileRuntime'],
    stateGroup: 'Mutable state',
    execState: ['Namespaces, transforms & origin', 'state.execution'],
    workspace: ['Boundaries, resources & diagnostics', 'state.workspace'],
    composite: ['Measurement cache & probe tokens', 'state.composite'],
  },
} as const;
