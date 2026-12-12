import type { ValueOf } from '@retikz/foundation';

/** 单元格级联决策来源类型枚举 */
export const TableCellPlanSourceKind = {
  /** 内置默认值 */
  Default: 'default',
  /** 表格默认样式来源层 */
  Defaults: 'defaults',
  /** 结构定义中显式编写的单元格值 */
  Structure: 'structure',
  /** 按声明顺序应用的视觉编码 */
  Encoding: 'encoding',
  /** 按声明顺序应用的根级单元格规则 */
  RootRule: 'rootRule',
} as const;

/** 单元格外观溯源使用的规范叶路径枚举 */
export const TableCellAppearanceTracePath = {
  /** 单元格背景填充 */
  BackgroundFill: '/background/fill',
  /** 单元格背景填充不透明度 */
  BackgroundFillOpacity: '/background/fillOpacity',
  /** 单元格内容主颜色 */
  ContentColor: '/content/defaults/style/color',
  /** 单元格内容填充 */
  ContentFill: '/content/defaults/style/fill',
  /** 单元格内容填充不透明度 */
  ContentFillOpacity: '/content/defaults/style/opacity/fill',
  /** 单元格内容描边 */
  ContentStroke: '/content/defaults/style/stroke',
  /** 单元格内容描边宽度 */
  ContentStrokeWidth: '/content/defaults/style/strokeWidth',
  /** 单元格内容描边不透明度 */
  ContentStrokeOpacity: '/content/defaults/style/opacity/stroke',
  /** 单元格内容整体不透明度 */
  ContentOpacity: '/content/defaults/style/opacity/overall',
  /** 内容共享默认阴影 */
  ContentShadow: '/content/defaults/style/shadow',
  /** 内容共享默认混合模式 */
  ContentBlendMode: '/content/defaults/style/blendMode',
  /** 内容共享默认虚线图案 */
  ContentDashPattern: '/content/defaults/style/dashPattern',
  /** 内容共享默认虚线偏移 */
  ContentDashOffset: '/content/defaults/style/dashOffset',
  /** 内容共享默认线帽 */
  ContentLineCap: '/content/defaults/style/lineCap',
  /** 内容共享默认线连接 */
  ContentLineJoin: '/content/defaults/style/lineJoin',
  /** Node 默认线帽 */
  ContentNodeDefaultLineCap: '/content/defaults/node/style/lineCap',
  /** Node 默认线连接 */
  ContentNodeDefaultLineJoin: '/content/defaults/node/style/lineJoin',
  /** 单元格内容样式重置配置 */
  ContentResetStyle: '/content/defaults/reset',
  /** Node 默认主颜色 */
  ContentNodeDefaultColor: '/content/defaults/node/style/color',
  /** Node 默认填充 */
  ContentNodeDefaultFill: '/content/defaults/node/style/fill',
  /** Node 默认填充规则 */
  ContentNodeDefaultFillRule: '/content/defaults/node/style/fillRule',
  /** Node 默认填充不透明度 */
  ContentNodeDefaultFillOpacity: '/content/defaults/node/style/opacity/fill',
  /** Node 默认描边 */
  ContentNodeDefaultStroke: '/content/defaults/node/style/stroke',
  /** Node 默认描边宽度 */
  ContentNodeDefaultStrokeWidth: '/content/defaults/node/style/strokeWidth',
  /** Node 默认描边不透明度 */
  ContentNodeDefaultStrokeOpacity: '/content/defaults/node/style/opacity/stroke',
  /** Node 默认整体不透明度 */
  ContentNodeDefaultOpacity: '/content/defaults/node/style/opacity/overall',
  /** Node 默认阴影 */
  ContentNodeDefaultShadow: '/content/defaults/node/style/shadow',
  /** Node 默认混合模式 */
  ContentNodeDefaultBlendMode: '/content/defaults/node/style/blendMode',
  /** Node 默认形状 */
  ContentNodeDefaultShape: '/content/defaults/node/shape',
  /** Node 默认边界 */
  ContentNodeDefaultBoundary: '/content/defaults/node/boundary',
  /** Node 默认旋转角度 */
  ContentNodeDefaultRotate: '/content/defaults/node/rotate',
  /** Node 默认对齐方式 */
  ContentNodeDefaultTextAlign: '/content/defaults/node/layout/textAlign',
  /** Node 默认行高 */
  ContentNodeDefaultLineHeight: '/content/defaults/node/layout/lineHeight',
  /** Node 默认文本最大宽度 */
  ContentNodeDefaultMaxTextWidth: '/content/defaults/node/layout/maxTextWidth',
  /** Node 默认文本换行策略 */
  ContentNodeDefaultTextWrap: '/content/defaults/node/layout/textWrap',
  /** Node 默认文本溢出策略 */
  ContentNodeDefaultTextOverflow: '/content/defaults/node/layout/textOverflow',
  /** Node 默认宽度 */
  ContentNodeDefaultWidth: '/content/defaults/node/layout/width',
  /** Node 默认虚线开关 */
  ContentNodeDefaultDashed: '/content/defaults/node/style/dashed',
  /** Node 默认点线开关 */
  ContentNodeDefaultDotted: '/content/defaults/node/style/dotted',
  /** Node 默认虚线图案 */
  ContentNodeDefaultDashPattern: '/content/defaults/node/style/dashPattern',
  /** Node 默认虚线偏移 */
  ContentNodeDefaultDashOffset: '/content/defaults/node/style/dashOffset',
  /** Node 默认圆角半径 */
  ContentNodeDefaultCornerRadius: '/content/defaults/node/cornerRadius',
  /** Node 默认最小尺寸 */
  ContentNodeDefaultMinimumSize: '/content/defaults/node/layout/minimumSize',
  /** Node 默认缩放 */
  ContentNodeDefaultScale: '/content/defaults/node/scale',
  /** Node 默认文本颜色 */
  ContentNodeDefaultTextColor: '/content/defaults/node/style/textColor',
  /** Node 默认内边距 */
  ContentNodeDefaultPadding: '/content/defaults/node/layout/padding',
  /** Node 默认外边距 */
  ContentNodeDefaultMargin: '/content/defaults/node/layout/margin',
  /** Node 默认字体族 */
  ContentNodeDefaultFontFamily: '/content/defaults/node/style/font/family',
  /** Node 默认字体大小 */
  ContentNodeDefaultFontSize: '/content/defaults/node/style/font/size',
  /** Node 默认字体粗细 */
  ContentNodeDefaultFontWeight: '/content/defaults/node/style/font/weight',
  /** Node 默认字体样式 */
  ContentNodeDefaultFontStyle: '/content/defaults/node/style/font/style',
  /** Path 默认主颜色 */
  ContentPathDefaultColor: '/content/defaults/path/style/color',
  /** Path 默认填充 */
  ContentPathDefaultFill: '/content/defaults/path/style/fill',
  /** Path 默认填充不透明度 */
  ContentPathDefaultFillOpacity: '/content/defaults/path/style/opacity/fill',
  /** Path 默认描边 */
  ContentPathDefaultStroke: '/content/defaults/path/style/stroke',
  /** Path 默认描边宽度 */
  ContentPathDefaultStrokeWidth: '/content/defaults/path/style/strokeWidth',
  /** Path 默认描边不透明度 */
  ContentPathDefaultStrokeOpacity: '/content/defaults/path/style/opacity/stroke',
  /** Path 默认整体不透明度 */
  ContentPathDefaultOpacity: '/content/defaults/path/style/opacity/overall',
  /** Path 默认阴影 */
  ContentPathDefaultShadow: '/content/defaults/path/style/shadow',
  /** Path 默认混合模式 */
  ContentPathDefaultBlendMode: '/content/defaults/path/style/blendMode',
  /** Path 默认虚线图案 */
  ContentPathDefaultDashPattern: '/content/defaults/path/style/dashPattern',
  /** Path 默认虚线偏移 */
  ContentPathDefaultDashOffset: '/content/defaults/path/style/dashOffset',
  /** Path 默认填充规则 */
  ContentPathDefaultFillRule: '/content/defaults/path/style/fillRule',
  /** Path 默认线帽 */
  ContentPathDefaultLineCap: '/content/defaults/path/style/lineCap',
  /** Path 默认线连接 */
  ContentPathDefaultLineJoin: '/content/defaults/path/style/lineJoin',
  /** Path 默认圆角 */
  ContentPathDefaultCornerRadius: '/content/defaults/path/cornerRadius',
  /** Path 默认旋转角度 */
  ContentPathDefaultRotate: '/content/defaults/path/rotate',
  /** Path 默认缩放 */
  ContentPathDefaultScale: '/content/defaults/path/scale',
  /** Node 标签默认颜色 */
  ContentNodeLabelDefaultColor: '/content/defaults/node/label/color',
  /** Node 标签默认文本颜色 */
  ContentNodeLabelDefaultTextColor: '/content/defaults/node/label/textColor',
  /** Node 标签默认文本对齐 */
  ContentNodeLabelDefaultTextAlign: '/content/defaults/node/label/textAlign',
  /** Node 标签默认行高 */
  ContentNodeLabelDefaultLineHeight: '/content/defaults/node/label/lineHeight',
  /** Node 标签默认折行宽度 */
  ContentNodeLabelDefaultMaxTextWidth: '/content/defaults/node/label/maxTextWidth',
  /** Node 标签默认文本换行策略 */
  ContentNodeLabelDefaultTextWrap: '/content/defaults/node/label/textWrap',
  /** Node 标签默认文本溢出策略 */
  ContentNodeLabelDefaultTextOverflow: '/content/defaults/node/label/textOverflow',
  /** Node 标签默认不透明度 */
  ContentNodeLabelDefaultOpacity: '/content/defaults/node/label/opacity',
  /** Node 标签默认位置 */
  ContentNodeLabelDefaultPosition: '/content/defaults/node/label/position',
  /** Node 标签默认对齐基准 */
  ContentNodeLabelDefaultAlign: '/content/defaults/node/label/align',
  /** Node 标签默认方位 */
  ContentNodeLabelDefaultPlacement: '/content/defaults/node/label/placement',
  /** Node 标签默认偏移距离 */
  ContentNodeLabelDefaultDistance: '/content/defaults/node/label/distance',
  /** Node 标签默认旋转角度 */
  ContentNodeLabelDefaultRotate: '/content/defaults/node/label/rotate',
  /** Node 标签默认保持正向可读 */
  ContentNodeLabelDefaultKeepUpright: '/content/defaults/node/label/keepUpright',
  /** Node 标签默认引线开关 */
  ContentNodeLabelDefaultPin: '/content/defaults/node/label/pin',
  /** Node 标签默认字体族 */
  ContentNodeLabelDefaultFontFamily: '/content/defaults/node/label/font/family',
  /** Node 标签默认字体大小 */
  ContentNodeLabelDefaultFontSize: '/content/defaults/node/label/font/size',
  /** Node 标签默认字体粗细 */
  ContentNodeLabelDefaultFontWeight: '/content/defaults/node/label/font/weight',
  /** Node 标签默认字体样式 */
  ContentNodeLabelDefaultFontStyle: '/content/defaults/node/label/font/style',
  /** Path 标签默认颜色 */
  ContentPathLabelDefaultColor: '/content/defaults/path/label/color',
  /** Path 标签默认文本颜色 */
  ContentPathLabelDefaultTextColor: '/content/defaults/path/label/textColor',
  /** Path 标签默认文本对齐 */
  ContentPathLabelDefaultTextAlign: '/content/defaults/path/label/textAlign',
  /** Path 标签默认行高 */
  ContentPathLabelDefaultLineHeight: '/content/defaults/path/label/lineHeight',
  /** Path 标签默认折行宽度 */
  ContentPathLabelDefaultMaxTextWidth: '/content/defaults/path/label/maxTextWidth',
  /** Path 标签默认文本换行策略 */
  ContentPathLabelDefaultTextWrap: '/content/defaults/path/label/textWrap',
  /** Path 标签默认文本溢出策略 */
  ContentPathLabelDefaultTextOverflow: '/content/defaults/path/label/textOverflow',
  /** Path 标签默认不透明度 */
  ContentPathLabelDefaultOpacity: '/content/defaults/path/label/opacity',
  /** Path 标签默认位置 */
  ContentPathLabelDefaultPosition: '/content/defaults/path/label/position',
  /** Path 标签默认定位几何 */
  ContentPathLabelDefaultPositionGeometry: '/content/defaults/path/label/positionGeometry',
  /** Path 标签默认定位模式 */
  ContentPathLabelDefaultPositionMode: '/content/defaults/path/label/positionMode',
  /** Path 标签默认所在侧 */
  ContentPathLabelDefaultSide: '/content/defaults/path/label/side',
  /** Path 标签默认沿路径倾斜 */
  ContentPathLabelDefaultSloped: '/content/defaults/path/label/sloped',
  /** Path 标签默认打断路径描边 */
  ContentPathLabelDefaultInterrupt: '/content/defaults/path/label/interrupt',
  /** Path 标签默认打断间隙 */
  ContentPathLabelDefaultGap: '/content/defaults/path/label/gap',
  /** Path 标签默认偏移距离 */
  ContentPathLabelDefaultDistance: '/content/defaults/path/label/distance',
  /** Path 标签默认字体族 */
  ContentPathLabelDefaultFontFamily: '/content/defaults/path/label/font/family',
  /** Path 标签默认字体大小 */
  ContentPathLabelDefaultFontSize: '/content/defaults/path/label/font/size',
  /** Path 标签默认字体粗细 */
  ContentPathLabelDefaultFontWeight: '/content/defaults/path/label/font/weight',
  /** Path 标签默认字体样式 */
  ContentPathLabelDefaultFontStyle: '/content/defaults/path/label/font/style',
  /** Path 箭头默认形状 */
  ContentPathArrowDefaultShape: '/content/defaults/path/arrow/shape',
  /** Path 箭头默认缩放 */
  ContentPathArrowDefaultScale: '/content/defaults/path/arrow/scale',
  /** Path 箭头默认长度 */
  ContentPathArrowDefaultLength: '/content/defaults/path/arrow/length',
  /** Path 箭头默认宽度 */
  ContentPathArrowDefaultWidth: '/content/defaults/path/arrow/width',
  /** Path 箭头默认颜色 */
  ContentPathArrowDefaultColor: '/content/defaults/path/arrow/color',
  /** Path 箭头默认自定义参数 */
  ContentPathArrowDefaultParams: '/content/defaults/path/arrow/params',
  /** Path 箭头默认填充 */
  ContentPathArrowDefaultFill: '/content/defaults/path/arrow/fill',
  /** Path 箭头默认填充规则 */
  ContentPathArrowDefaultFillRule: '/content/defaults/path/arrow/fillRule',
  /** Path 箭头默认混合模式 */
  ContentPathArrowDefaultBlendMode: '/content/defaults/path/arrow/blendMode',
  /** Path 箭头默认阴影 */
  ContentPathArrowDefaultShadow: '/content/defaults/path/arrow/shadow',
  /** Path 箭头默认不透明度 */
  ContentPathArrowDefaultOpacity: '/content/defaults/path/arrow/opacity',
  /** Path 箭头默认描边宽度 */
  ContentPathArrowDefaultStrokeWidth: '/content/defaults/path/arrow/strokeWidth',
  /** Path 箭头默认起点标记 */
  ContentPathArrowDefaultStart: '/content/defaults/path/arrow/start',
  /** Path 箭头默认终点标记 */
  ContentPathArrowDefaultEnd: '/content/defaults/path/arrow/end',
  /** Path 箭头默认描边 */
  ContentPathArrowDefaultStroke: '/content/defaults/path/arrow/stroke',
  /** Path 箭头默认虚线图案 */
  ContentPathArrowDefaultDashPattern: '/content/defaults/path/arrow/dashPattern',
  /** Path 箭头默认虚线偏移 */
  ContentPathArrowDefaultDashOffset: '/content/defaults/path/arrow/dashOffset',
  /** Path 箭头默认线帽 */
  ContentPathArrowDefaultLineCap: '/content/defaults/path/arrow/lineCap',
  /** Path 箭头默认线连接 */
  ContentPathArrowDefaultLineJoin: '/content/defaults/path/arrow/lineJoin',
  /** 单元格上侧边框 */
  BorderTop: '/borders/top',
  /** 单元格右侧边框 */
  BorderRight: '/borders/right',
  /** 单元格下侧边框 */
  BorderBottom: '/borders/bottom',
  /** 单元格左侧边框 */
  BorderLeft: '/borders/left',
} as const;

/** 单元格级联决策来源类型 */
export type TableCellPlanSourceKind = ValueOf<typeof TableCellPlanSourceKind>;

/** 单元格外观溯源叶路径 */
export type TableCellAppearanceTracePath = ValueOf<typeof TableCellAppearanceTracePath>;
