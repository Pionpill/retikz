export const metricsOverviewI18n = {
  zh: {
    input: ['文本与字体声明', 'Node 内容与路径标签'],
    measurer: ['文字测量器', '返回宽 / 高与上下行距'],
    fallbackGroup: '三级测量回退',
    explicit: ['1. 显式 measureText', '调用方注入，最高优先'],
    canvas: ['2. 浏览器 Canvas 2D', '宿主默认惰性探测'],
    fallback: ['3. Core 估算器', '无 DOM / Node 环境兜底'],
    core: ['Core 布局与锚点', '计算尺寸、换行与边缘交点'],
    scene: ['Scene 固定坐标', '锁定行布局与基线'],
    render: ['SVG / Canvas 渲染', '直接绘制，不再重算'],
  },
  en: {
    input: ['Text & font specs', 'Node text & path labels'],
    measurer: ['Text measurer', 'Width, height & baseline'],
    fallbackGroup: 'Three-tier fallback',
    explicit: ['1. Explicit measureText', 'Caller-injected, highest priority'],
    canvas: ['2. Browser Canvas 2D', 'Lazy host default'],
    fallback: ['3. Core estimator', 'Headless / SSR fallback'],
    core: ['Core layout & anchors', 'Box size, wrapping & edges'],
    scene: ['Resolved Scene', 'Locked lines & baselines'],
    render: ['SVG / Canvas render', 'Draw directly, no re-measure'],
  },
} as const;
