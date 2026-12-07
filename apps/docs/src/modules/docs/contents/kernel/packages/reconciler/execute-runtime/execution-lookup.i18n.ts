/** 名称与坐标查找流程的双语标签 */
export const executionLookupI18n = {
  zh: {
    local: ['内层局部中心', '[10, 5]'],
    global: ['叠加平移投影', '[110, 5]'],
    frameGroup: '局部名称帧（localNamespace）',
    inner: ['登记内层 A', 'entryMap.set("A")'],
    path: ['路径命中内层 A', 'lookupReference("A")'],
    outer: ['弹栈恢复根 A', 'popFrame()'],
  },
  en: {
    local: ['Inner local center', '[10, 5]'],
    global: ['Project by +100', '[110, 5]'],
    frameGroup: 'Local namespace frame',
    inner: ['Bind inner A', 'entryMap.set("A")'],
    path: ['Path finds inner A', 'lookupReference("A")'],
    outer: ['Pop & restore root A', 'popFrame()'],
  },
} as const;
