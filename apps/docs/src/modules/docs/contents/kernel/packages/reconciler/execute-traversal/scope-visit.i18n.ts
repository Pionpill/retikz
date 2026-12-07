/** 作用域遍历流程的双语标签 */
export const scopeVisitI18n = {
  zh: {
    enter: ['准备子执行帧', 'prepareScopeExecution'],
    visit: ['遍历本层子项', 'children'],
    reconcileGroup: '后置变换与路径回填',
    layout: ['确定作用域布局', 'compileScope'],
    project: ['补齐几何变换', 'project'],
    paths: ['回填本层路径', 'flushPendingPathEmissions'],
    transforms: ['变换链与局部帧', 'transformChains · namespaceStack'],
    exit: ['弹栈并发布给父层', 'dispose → publish'],
  },
  en: {
    enter: ['Prepare child frame', 'prepareScopeExecution'],
    visit: ['Visit children', 'children'],
    reconcileGroup: 'Post-transforms & path flush',
    layout: ['Compute scope layout', 'compileScope'],
    project: ['Project geometry', 'project'],
    paths: ['Flush local paths', 'flushPendingPathEmissions'],
    transforms: ['Transforms & namespace', 'transformChains · namespaceStack'],
    exit: ['Leave & publish', 'dispose → publish'],
  },
} as const;
