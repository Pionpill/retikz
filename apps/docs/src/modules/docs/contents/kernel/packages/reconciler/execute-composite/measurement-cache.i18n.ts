/** 测量缓存命中与未命中路径的双语标签 */
export const measurementCacheI18n = {
  zh: {
    request: ['发起测量请求', 'measureChild(A, proposal, "x")'],
    hit: ['命中 LRU 缓存', '直接返回冻结 LayoutContribution'],
    missGroup: '未命中：隔离试算并写回',
    probe: ['隔离试算子项', 'evaluateCompositeLayout'],
    write: ['写入 4096 LRU', 'setMeasurement(key, result)'],
    result: ['返回轴向尺寸贡献', '{ axis: "x", width: 80 }'],
  },
  en: {
    request: ['Measure request', 'measureChild(A, proposal, "x")'],
    hit: ['LRU cache hit', 'Return frozen LayoutContribution'],
    missGroup: 'Miss: probe & store',
    probe: ['Isolated child probe', 'evaluateCompositeLayout'],
    write: ['Store in 4096 LRU', 'setMeasurement(key, result)'],
    result: ['Axis contribution', '{ axis: "x", width: 80 }'],
  },
} as const;
