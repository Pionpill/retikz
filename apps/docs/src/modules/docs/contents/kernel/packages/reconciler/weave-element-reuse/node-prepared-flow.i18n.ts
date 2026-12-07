/** Node prepare 缓存部分复用流程图的双语标签 */
export const nodePreparedFlowI18n = {
  zh: {
    checkLayout: ['比对主体几何与引用', 'referencesValid · layoutInputs'],
    branchA: '分支 A · 几何失效',
    measureCheck: ['比对测量输入（忽略位置）', 'compareNodeMeasurementInputs'],
    measureSlice: ['传入测量切片', 'content · frame · label.measurement'],
    branchB: '分支 B · 几何有效',
    layoutSlice: ['重播定位读取并复用 layout', 'content · frame · stablePlacement · labels'],
    emitSlice: ['逐项复用 emit 并精确回灌', 'frame · content · labels · restoreDrawing'],
    compileNode: ['带切片调用 Core', 'compileNode(canon, ctx, prepared)'],
  },
  en: {
    checkLayout: ['Check body geometry & reads', 'referencesValid · layoutInputs'],
    branchA: 'Branch A · Geometry changed',
    measureCheck: ['Check measurement (no position)', 'compareNodeMeasurementInputs'],
    measureSlice: ['Pass measurement slices', 'content · frame · label.measurement'],
    branchB: 'Branch B · Geometry intact',
    layoutSlice: ['Replay reads & reuse layout', 'content · frame · stablePlacement · labels'],
    emitSlice: ['Reuse emit & restore resources', 'frame · content · labels · restoreDrawing'],
    compileNode: ['Run Core with slices', 'compileNode(canon, ctx, prepared)'],
  },
} as const;
