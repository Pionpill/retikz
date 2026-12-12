/** 节点及 Frame 标题共用的可选正文来源 */
const nodeContentBranches = [
  { value: 'text', field: 'text', required: true, label: { zh: '正文属性', en: 'Text prop' } },
  { value: 'children', field: 'text', type: 'never', label: { zh: 'JSX 子元素', en: 'JSX children' } },
] as const;

/** 区间与点标记共享同一组可选、互斥的视图绑定 */
const markViewBranches = [
  {
    value: 'coordinateView',
    field: 'coordinateView',
    type: 'string',
    label: { zh: '坐标视图', en: 'Coordinate view' },
  },
  { value: 'facetId', field: 'facetId', type: 'string', label: { zh: '分面', en: 'Facet' } },
  { value: 'trackId', field: 'trackId', type: 'string', label: { zh: '轨道', en: 'Track' } },
  { value: 'xAxisId', field: 'xAxisId', type: 'string', label: { zh: 'X 轴', en: 'X axis' } },
  { value: 'yAxisId', field: 'yAxisId', type: 'string', label: { zh: 'Y 轴', en: 'Y axis' } },
] as const;

/** LLM 审阅的分支名称，以判别字段类型或入口必填性匹配，避免依赖 TypeScript 分支顺序 */
export const apiReferenceBranchLabels: Readonly<
  Partial<
    Record<
      string,
      ReadonlyArray<{
        value: string;
        field: string;
        type?: string;
        required?: boolean;
        and?: ReadonlyArray<{ field: string; type?: string; required?: boolean }>;
        label: { zh: string; en: string };
      }>
    >
  >
> = {
  '@retikz/cli#SchemaDescriptionResult': [
    { value: 'packages', field: 'packages', required: true, label: { zh: '包目录', en: 'Package list' } },
    { value: 'catalog', field: 'schemas', required: true, label: { zh: '组件目录', en: 'Component catalog' } },
    { value: 'detail', field: 'schema', required: true, label: { zh: '组件契约', en: 'Component schema' } },
  ],
  '@retikz/plot-react#IntervalMarkProps': markViewBranches,
  '@retikz/plot-react#PointMarkProps': markViewBranches,
  '@retikz/plot-react#PlotAxisProps': [
    {
      value: 'coordinateView',
      field: 'coordinateView',
      type: 'string',
      label: { zh: '坐标视图', en: 'Coordinate view' },
    },
    { value: 'facetId', field: 'facetId', type: 'string', label: { zh: '分面', en: 'Facet' } },
    { value: 'scaffoldId', field: 'scaffoldId', type: 'string', label: { zh: '脚手架', en: 'Scaffold' } },
    { value: 'trackId', field: 'trackId', type: 'string', label: { zh: '轨道', en: 'Track' } },
  ],
  '@retikz/plot-react#PlotScaleProps': [
    { value: 'log', field: 'type', type: "'log'", label: { zh: '对数', en: 'Logarithmic' } },
    { value: 'symlog', field: 'type', type: "'symlog'", label: { zh: '对称对数', en: 'Symmetric logarithmic' } },
    {
      value: 'continuous',
      field: 'singleValueSpan',
      label: { zh: '连续映射', en: 'Continuous mapping' },
      and: [
        { field: 'base', type: 'never' },
        { field: 'constant', type: 'never' },
      ],
    },
    { value: 'band', field: 'type', type: "'band'", label: { zh: '分类带宽', en: 'Category bands' } },
    { value: 'point', field: 'type', type: "'point'", label: { zh: '分类点位', en: 'Category points' } },
  ],
  '@retikz/plot-vanilla#InputPlotScale': [
    { value: 'log', field: 'type', type: "'log'", label: { zh: '对数', en: 'Logarithmic' } },
    { value: 'symlog', field: 'type', type: "'symlog'", label: { zh: '对称对数', en: 'Symmetric logarithmic' } },
    {
      value: 'continuous',
      field: 'singleValueSpan',
      label: { zh: '连续映射', en: 'Continuous mapping' },
      and: [
        { field: 'base', type: 'never' },
        { field: 'constant', type: 'never' },
      ],
    },
    { value: 'band', field: 'type', type: "'band'", label: { zh: '分类带宽', en: 'Category bands' } },
    { value: 'point', field: 'type', type: "'point'", label: { zh: '分类点位', en: 'Category points' } },
  ],
  '@retikz/plot#CellGeometry': [
    { value: 'rect', field: 'kind', type: "'rect'", label: { zh: '矩形', en: 'Rectangle' } },
    { value: 'sector', field: 'kind', type: "'sector'", label: { zh: '环形扇区', en: 'Annular sector' } },
    { value: 'contour', field: 'kind', type: "'contour'", label: { zh: '轮廓', en: 'Contour' } },
  ],
  '@retikz/core#IRAnimationTrack': [
    {
      value: 'opacity',
      field: 'property',
      type: '"opacity" | "fillOpacity" | "strokeOpacity" | "pathDraw"',
      label: { zh: '透明度与进度', en: 'Opacity and progress' },
    },
    { value: 'stroke-width', field: 'property', type: '"strokeWidth"', label: { zh: '描边宽度', en: 'Stroke width' } },
    { value: 'dash-offset', field: 'property', type: '"dashOffset"', label: { zh: '虚线偏移', en: 'Dash offset' } },
    { value: 'color', field: 'property', type: '"fill" | "stroke"', label: { zh: '颜色', en: 'Color' } },
    {
      value: 'transform',
      field: 'property',
      type: '"translateX" | "translateY" | "rotate" | "scale" | "scaleX" | "scaleY"',
      label: { zh: '变换', en: 'Transform' },
    },
    { value: 'camera', field: 'property', type: '"viewBox"', label: { zh: '镜头', en: 'Camera' } },
  ],
  '@retikz/plot-react#PathMarkProps': [
    { value: 'encodings', field: 'encodings', required: true, label: { zh: '显式编码', en: 'Explicit encodings' } },
    { value: 'way', field: 'way', required: true, label: { zh: '路径简写', en: 'Way shorthand' } },
    { value: 'children', field: 'children', required: true, label: { zh: '步骤子组件', en: 'Step children' } },
  ],
  '@retikz/plot#ChannelDefinition': [
    { value: 'label', field: 'kind', type: '"label"', label: { zh: '标签', en: 'Label' } },
    { value: 'position', field: 'kind', type: '"position"', label: { zh: '位置', en: 'Position' } },
    { value: 'mark', field: 'kind', type: '"mark"', label: { zh: '图元', en: 'Mark' } },
    { value: 'node', field: 'kind', type: '"node"', label: { zh: '节点', en: 'Node' } },
    { value: 'path', field: 'kind', type: '"path"', label: { zh: '路径', en: 'Path' } },
    { value: 'scope', field: 'kind', type: '"scope"', label: { zh: '作用域', en: 'Scope' } },
  ],
  '@retikz/plot#AnyChannelDefinition': [
    { value: 'label', field: 'kind', type: '"label"', label: { zh: '标签', en: 'Label' } },
    { value: 'position', field: 'kind', type: '"position"', label: { zh: '位置', en: 'Position' } },
    { value: 'mark', field: 'kind', type: 'typeof ChannelDefinitionKind.Mark', label: { zh: '图元', en: 'Mark' } },
    { value: 'node', field: 'kind', type: 'typeof ChannelDefinitionKind.Node', label: { zh: '节点', en: 'Node' } },
    { value: 'path', field: 'kind', type: 'typeof ChannelDefinitionKind.Path', label: { zh: '路径', en: 'Path' } },
    { value: 'scope', field: 'kind', type: 'typeof ChannelDefinitionKind.Scope', label: { zh: '作用域', en: 'Scope' } },
  ],
  '@retikz/plot#ChannelOutputSpace': [
    { value: 'color', field: 'outputKind', type: "'color'", label: { zh: '颜色', en: 'color' } },
    { value: 'number', field: 'outputKind', type: "'number'", label: { zh: '数值', en: 'number' } },
    { value: 'symbol', field: 'outputKind', type: "'symbol'", label: { zh: '符号', en: 'symbol' } },
    { value: 'boolean', field: 'outputKind', type: "'boolean'", label: { zh: '布尔值', en: 'boolean' } },
    { value: 'array', field: 'outputKind', type: "'array'", label: { zh: '数组', en: 'array' } },
    { value: 'object', field: 'outputKind', type: "'object'", label: { zh: '对象', en: 'object' } },
    { value: 'json', field: 'outputKind', type: "'json'", label: { zh: 'JSON', en: 'json' } },
  ],
  '@retikz/plot#FieldChannel': [
    { value: 'binding', field: 'value', required: false, label: { zh: '编码绑定', en: 'Encoding binding' } },
    { value: 'style', field: 'kind', required: true, label: { zh: '样式取值', en: 'Style value' } },
  ],
  '@retikz/data#DataLineageEvent': [
    { value: 'source', field: 'kind', type: "'source'", label: { zh: '输入来源', en: 'Source' } },
    { value: 'transformStep', field: 'kind', type: "'transformStep'", label: { zh: '变换阶段', en: 'Transform step' } },
    { value: 'fieldFlow', field: 'kind', type: "'fieldFlow'", label: { zh: '字段流', en: 'Field flow' } },
    {
      value: 'reducerOperation',
      field: 'kind',
      type: "'reducerOperation'",
      label: { zh: '规约操作', en: 'Reducer operation' },
    },
    {
      value: 'selectorOperation',
      field: 'kind',
      type: "'selectorOperation'",
      label: { zh: '选择操作', en: 'Selector operation' },
    },
    { value: 'rowSample', field: 'kind', type: "'rowSample'", label: { zh: '行样本', en: 'Row sample' } },
  ],
  '@retikz/data#DataInputBinding': [
    { value: 'rows', field: 'kind', type: "'rows'", label: { zh: '行数据', en: 'Rows' } },
    { value: 'result', field: 'kind', type: "'result'", label: { zh: '已计算结果', en: 'Computed result' } },
    { value: 'source', field: 'kind', type: "'source'", label: { zh: '原生数据源', en: 'Native source' } },
  ],
  '@retikz/data#RegressionImplementation': [
    {
      value: 'sync',
      field: 'fit',
      required: true,
      and: [{ field: 'fitAsync', required: false }],
      label: { zh: '同步能力，可选异步入口', en: 'Synchronous, optional async entry' },
    },
    {
      value: 'async',
      field: 'fitAsync',
      required: true,
      and: [{ field: 'fit', required: false }],
      label: { zh: '异步能力，可选同步入口', en: 'Asynchronous, optional sync entry' },
    },
  ],
  '@retikz/data#AnyRegressionImplementation': [
    {
      value: 'sync',
      field: 'fit',
      required: true,
      and: [{ field: 'fitAsync', required: false }],
      label: { zh: '同步能力，可选异步入口', en: 'Synchronous, optional async entry' },
    },
    {
      value: 'async',
      field: 'fitAsync',
      required: true,
      and: [{ field: 'fit', required: false }],
      label: { zh: '异步能力，可选同步入口', en: 'Asynchronous, optional sync entry' },
    },
  ],
  '@retikz/data#DataTransformDependency': [
    { value: 'reducer', field: 'type', type: "'reducer'", label: { zh: '归约依赖', en: 'Reducer' } },
    { value: 'selector', field: 'type', type: "'selector'", label: { zh: '行选择依赖', en: 'Selector' } },
    { value: 'regression', field: 'type', type: "'regression'", label: { zh: '拟合依赖', en: 'Regression' } },
  ],
  '@retikz/data#DataTransformInputDescriptor': [
    { value: 'source', field: 'kind', type: "'source'", label: { zh: '原生源预检', en: 'Source descriptor' } },
    { value: 'result', field: 'kind', type: "'result'", label: { zh: '结果模型预检', en: 'Result descriptor' } },
  ],
  '@retikz/data#InputDataTransformStage': [
    { value: 'source', field: 'kind', type: "'source'", label: { zh: '原生数据源', en: 'Native source' } },
    { value: 'result', field: 'kind', type: "'result'", label: { zh: '前一阶段结果', en: 'Previous result' } },
  ],
  '@retikz/data#DataTransformStageSupport': [
    { value: 'supported', field: 'kind', type: "'supported'", label: { zh: '支持', en: 'Supported' } },
    { value: 'unsupported', field: 'kind', type: "'unsupported'", label: { zh: '不支持', en: 'Unsupported' } },
  ],
  '@retikz/data#DataTransformPreparation': [
    { value: 'ready', field: 'kind', type: "'ready'", label: { zh: '准备完成', en: 'Ready' } },
    { value: 'unsupported', field: 'kind', type: "'unsupported'", label: { zh: '不支持', en: 'Unsupported' } },
  ],
  '@retikz/data#DataTransformOutputModel': [
    { value: 'preserve', field: 'kind', type: "'preserve'", label: { zh: '保留并派生字段', en: 'Preserve fields' } },
    { value: 'replace', field: 'kind', type: "'replace'", label: { zh: '替换字段集合', en: 'Replace fields' } },
  ],
  '@retikz/data#IRDataDensityBandwidth': [
    { value: 'silverman', field: 'kind', type: '"silverman"', label: { zh: '自动带宽', en: 'Silverman bandwidth' } },
    { value: 'value', field: 'kind', type: '"value"', label: { zh: '显式带宽', en: 'Explicit bandwidth' } },
  ],
  '@retikz/data#IRDataFieldDefinition': [
    { value: 'categorical', field: 'type', type: '"categorical"', label: { zh: '离散类别', en: 'Categorical' } },
    {
      value: 'measured',
      field: 'type',
      type: '"continuous" | "temporal"',
      label: { zh: '连续数值或时间', en: 'Continuous or temporal' },
    },
    { value: 'inferred', field: 'type', required: false, label: { zh: '推断类型', en: 'Inferred type' } },
  ],
  '@retikz/standard/collection#IRArray': [
    { value: 'items', field: 'items', required: true, label: { zh: '显式单元格', en: 'Explicit cells' } },
    { value: 'data', field: 'data', required: true, label: { zh: 'JSON 数据', en: 'JSON data' } },
    { value: 'skeleton', field: 'skeleton', required: true, label: { zh: '示意骨架', en: 'Skeleton' } },
  ],
  '@retikz/standard-react/shape#CircleProps': [
    { value: 'radius-0', field: 'radius', required: true, label: { zh: '半径', en: 'Radius' } },
    { value: 'diameter-1', field: 'diameter', required: true, label: { zh: '直径', en: 'Diameter' } },
    { value: 'from-2', field: 'from', required: true, label: { zh: '直径端点', en: 'Diameter endpoints' } },
    { value: 'corner1-3', field: 'corner1', required: true, label: { zh: '包围框角点', en: 'Bounding corners' } },
    { value: 'box-4', field: 'box', required: true, label: { zh: '包围框', en: 'Bounding box' } },
  ],
  '@retikz/standard-vanilla/shape#InputCircle': [
    { value: 'radius-0', field: 'radius', required: true, label: { zh: '半径', en: 'Radius' } },
    { value: 'diameter-1', field: 'diameter', required: true, label: { zh: '直径', en: 'Diameter' } },
    { value: 'from-2', field: 'from', required: true, label: { zh: '直径端点', en: 'Diameter endpoints' } },
    { value: 'corner1-3', field: 'corner1', required: true, label: { zh: '包围框角点', en: 'Bounding corners' } },
    { value: 'box-4', field: 'box', required: true, label: { zh: '包围框', en: 'Bounding box' } },
  ],
  '@retikz/standard/shape#IRCircle': [
    { value: 'radius', field: 'radius', required: true, label: { zh: '半径', en: 'Radius' } },
    { value: 'diameter', field: 'diameter', required: true, label: { zh: '直径', en: 'Diameter' } },
    { value: 'from', field: 'from', required: true, label: { zh: '直径端点', en: 'Diameter endpoints' } },
    { value: 'corner1', field: 'corner1', required: true, label: { zh: '包围框角点', en: 'Bounding corners' } },
    { value: 'box', field: 'box', required: true, label: { zh: '包围框', en: 'Bounding box' } },
  ],
  '@retikz/standard-react/shape#EllipseProps': [
    { value: 'radius-0', field: 'radius', required: true, label: { zh: '轴半径', en: 'Axis radii' } },
    { value: 'diameterX-1', field: 'diameterX', required: true, label: { zh: '轴直径', en: 'Axis diameters' } },
    { value: 'corner1-2', field: 'corner1', required: true, label: { zh: '包围框角点', en: 'Bounding corners' } },
    { value: 'box-3', field: 'box', required: true, label: { zh: '包围框', en: 'Bounding box' } },
  ],
  '@retikz/standard-vanilla/shape#InputEllipse': [
    { value: 'radius-0', field: 'radius', required: true, label: { zh: '轴半径', en: 'Axis radii' } },
    { value: 'diameterX-1', field: 'diameterX', required: true, label: { zh: '轴直径', en: 'Axis diameters' } },
    { value: 'corner1-2', field: 'corner1', required: true, label: { zh: '包围框角点', en: 'Bounding corners' } },
    { value: 'box-3', field: 'box', required: true, label: { zh: '包围框', en: 'Bounding box' } },
  ],
  '@retikz/standard/shape#IREllipse': [
    { value: 'radius', field: 'radius', required: true, label: { zh: '轴半径', en: 'Axis radii' } },
    { value: 'diameterX', field: 'diameterX', required: true, label: { zh: '轴直径', en: 'Axis diameters' } },
    { value: 'corner1', field: 'corner1', required: true, label: { zh: '包围框角点', en: 'Bounding corners' } },
    { value: 'box', field: 'box', required: true, label: { zh: '包围框', en: 'Bounding box' } },
  ],
  '@retikz/standard-react/shape#RectangleProps': [
    { value: 'corner2-0', field: 'corner2', required: true, label: { zh: '对角点', en: 'Opposite corners' } },
    {
      value: 'center-1',
      field: 'center',
      required: true,
      and: [{ field: 'width', required: true }],
      label: { zh: '中心与宽高', en: 'Center and dimensions' },
    },
    { value: 'side-2', field: 'side', required: true, label: { zh: '正方形', en: 'Square' } },
    {
      value: 'width-3',
      field: 'width',
      required: true,
      and: [{ field: 'corner1', required: true }],
      label: { zh: '角点与宽高', en: 'Corner and dimensions' },
    },
  ],
  '@retikz/standard-vanilla/shape#InputRectangle': [
    { value: 'corner2-0', field: 'corner2', required: true, label: { zh: '对角点', en: 'Opposite corners' } },
    {
      value: 'center-1',
      field: 'center',
      required: true,
      and: [{ field: 'width', required: true }],
      label: { zh: '中心与宽高', en: 'Center and dimensions' },
    },
    { value: 'side-2', field: 'side', required: true, label: { zh: '正方形', en: 'Square' } },
    {
      value: 'width-3',
      field: 'width',
      required: true,
      and: [{ field: 'corner1', required: true }],
      label: { zh: '角点与宽高', en: 'Corner and dimensions' },
    },
  ],
  '@retikz/standard/shape#IRRectangle': [
    { value: 'corner2', field: 'corner2', required: true, label: { zh: '对角点', en: 'Opposite corners' } },
    {
      value: 'center',
      field: 'center',
      required: true,
      and: [{ field: 'width', required: true }],
      label: { zh: '中心与宽高', en: 'Center and dimensions' },
    },
    { value: 'side', field: 'side', required: true, label: { zh: '正方形', en: 'Square' } },
    {
      value: 'width',
      field: 'width',
      required: true,
      and: [{ field: 'corner1', required: true }],
      label: { zh: '角点与宽高', en: 'Corner and dimensions' },
    },
  ],
  '@retikz/standard-react/shape#PolygonProps': [
    { value: 'radius-0', field: 'radius', required: true, label: { zh: '外接半径', en: 'Circumradius' } },
    { value: 'sideLength-1', field: 'sideLength', required: true, label: { zh: '边长', en: 'Side length' } },
  ],
  '@retikz/standard-react/shape#StarProps': [
    { value: 'innerRadius-0', field: 'innerRadius', required: true, label: { zh: '内半径', en: 'Inner radius' } },
    {
      value: 'innerRatio-1',
      field: 'innerRatio',
      type: 'number',
      label: { zh: '内半径比例', en: 'Inner radius ratio' },
    },
  ],
  '@retikz/standard-react/shape#SectorProps': [
    { value: 'innerRadius-0', field: 'innerRadius', type: '0', label: { zh: '圆形扇区', en: 'Circular sector' } },
    {
      value: 'innerRadius-1',
      field: 'innerRadius',
      type: '{ x: 0; y: 0; }',
      label: { zh: '椭圆扇区', en: 'Elliptical sector' },
    },
    { value: 'innerRadius-2', field: 'innerRadius', type: 'number', label: { zh: '圆环扇区', en: 'Annular sector' } },
    {
      value: 'innerRadius-3',
      field: 'innerRadius',
      type: '{ x: number; y: number; }',
      label: { zh: '椭圆环扇区', en: 'Elliptical annular sector' },
    },
  ],
  '@retikz/standard-vanilla/shape#InputSector': [
    { value: 'innerRadius-0', field: 'innerRadius', type: '0', label: { zh: '圆形扇区', en: 'Circular sector' } },
    {
      value: 'innerRadius-1',
      field: 'innerRadius',
      type: '{ x: 0; y: 0; }',
      label: { zh: '椭圆扇区', en: 'Elliptical sector' },
    },
    { value: 'innerRadius-2', field: 'innerRadius', type: 'number', label: { zh: '圆环扇区', en: 'Annular sector' } },
    {
      value: 'innerRadius-3',
      field: 'innerRadius',
      type: '{ x: number; y: number; }',
      label: { zh: '椭圆环扇区', en: 'Elliptical annular sector' },
    },
  ],
  '@retikz/standard/shape#IRSector': [
    { value: 'circular', field: 'innerRadius', type: '0', label: { zh: '圆形扇区', en: 'Circular sector' } },
    {
      value: 'elliptical',
      field: 'innerRadius',
      type: '{ x: 0; y: 0; }',
      label: { zh: '椭圆扇区', en: 'Elliptical sector' },
    },
    { value: 'annular', field: 'innerRadius', type: 'number', label: { zh: '圆环扇区', en: 'Annular sector' } },
    {
      value: 'elliptical-annular',
      field: 'innerRadius',
      type: '{ x: number; y: number; }',
      label: { zh: '椭圆环扇区', en: 'Elliptical annular sector' },
    },
  ],
  '@retikz/graph-vanilla#RelationOptions': [
    { value: 'route', field: 'way', type: 'never', label: { zh: '路径步骤', en: 'Route steps' } },
    { value: 'way', field: 'way', required: true, label: { zh: 'Way 路径', en: 'Way path' } },
  ],
  '@retikz/standard-react/collection#ArrayProps': [
    { value: 'items', field: 'items', required: true, label: { zh: '显式单元格', en: 'Explicit cells' } },
    { value: 'data', field: 'data', required: true, label: { zh: 'JSON 数据', en: 'JSON data' } },
    { value: 'skeleton', field: 'skeleton', required: true, label: { zh: '示意骨架', en: 'Skeleton' } },
    { value: 'children', field: 'children', type: 'ReactNode', label: { zh: 'JSX 子项', en: 'JSX children' } },
  ],
  '@retikz/standard-react/collection#MatrixProps': [
    { value: 'items', field: 'items', required: true, label: { zh: '显式单元格', en: 'Explicit cells' } },
    { value: 'data', field: 'data', required: true, label: { zh: 'JSON 数据', en: 'JSON data' } },
    { value: 'skeleton', field: 'skeleton', required: true, label: { zh: '示意骨架', en: 'Skeleton' } },
    { value: 'children', field: 'children', type: 'ReactNode', label: { zh: 'JSX 子项', en: 'JSX children' } },
  ],
  '@retikz/standard-react/collection#MapProps': [
    { value: 'entries', field: 'entries', required: true, label: { zh: '显式单元格', en: 'Explicit cells' } },
    { value: 'data', field: 'data', required: true, label: { zh: 'JSON 数据', en: 'JSON data' } },
    { value: 'skeleton', field: 'skeleton', required: true, label: { zh: '示意骨架', en: 'Skeleton' } },
    { value: 'children', field: 'children', type: 'ReactNode', label: { zh: 'JSX 子项', en: 'JSX children' } },
  ],
  '@retikz/standard-react/presentation#LegendProps': [
    {
      value: 'items',
      field: 'kind',
      type: 'typeof LegendContentKind.Items',
      label: { zh: '离散条目', en: 'Discrete items' },
    },
    {
      value: 'ramp',
      field: 'kind',
      type: 'typeof LegendContentKind.Ramp',
      label: { zh: '连续样本', en: 'Continuous sample' },
    },
  ],
  '@retikz/graph-vanilla#InputRelation': [
    { value: 'route', field: 'way', type: 'never', label: { zh: '路径步骤', en: 'Route steps' } },
    { value: 'way', field: 'way', required: true, label: { zh: 'Way 路径', en: 'Way path' } },
  ],
  '@retikz/diagram#FlowBezierRoute': [
    { value: 'curve', field: 'kind', type: "'curve'", label: { zh: '二次贝塞尔', en: 'Quadratic Bezier' } },
    { value: 'cubic', field: 'kind', type: "'cubic'", label: { zh: '三次贝塞尔', en: 'Cubic Bezier' } },
  ],
  '@retikz/diagram#FlowBezierRouting': [
    { value: 'curve', field: 'kind', type: "'curve'", label: { zh: '二次贝塞尔', en: 'Quadratic Bezier' } },
    {
      value: 'cubic-auto',
      field: 'control1',
      type: 'never',
      label: { zh: '自动三次贝塞尔', en: 'Automatic cubic Bezier' },
    },
    {
      value: 'cubic-explicit',
      field: 'control1',
      type: 'Readonly<Position>',
      label: { zh: '显式三次贝塞尔', en: 'Explicit cubic Bezier' },
    },
  ],
  '@retikz/diagram#FlowRoutingCapability': [
    {
      value: 'regular',
      field: 'kind',
      type: "Exclude<FlowRoutingKind, 'curve' | 'cubic'>",
      label: { zh: '常规路由', en: 'Regular routing' },
    },
    {
      value: 'bezier',
      field: 'modes',
      type: "ReadonlyArray<'auto' | 'explicit'>",
      label: { zh: '贝塞尔能力', en: 'Bezier capabilities' },
    },
  ],
  '@retikz/diagram#FlowBendRoute': [
    { value: 'symmetric', field: 'bendAngle', type: 'number', label: { zh: '对称弯曲', en: 'Symmetric bend' } },
    { value: 'tangent', field: 'outAngle', type: 'number', label: { zh: '切线弯曲', en: 'Tangent bend' } },
  ],
  '@retikz/diagram#FlowLayoutRouting': [
    { value: 'smooth', field: 'kind', type: "'smooth'", label: { zh: '过点曲线', en: 'Through-point curve' } },
    { value: 'curve', field: 'kind', type: "'curve'", label: { zh: '二次贝塞尔', en: 'Quadratic Bezier' } },
    {
      value: 'cubic-auto',
      field: 'control1',
      type: 'never',
      label: { zh: '自动三次贝塞尔', en: 'Automatic cubic Bezier' },
    },
    {
      value: 'cubic-explicit',
      field: 'control1',
      type: 'Readonly<Position>',
      label: { zh: '显式三次贝塞尔', en: 'Explicit cubic Bezier' },
    },

    { value: 'straight', field: 'kind', type: "'straight'", label: { zh: '直线', en: 'Straight' } },
    { value: 'axis', field: 'kind', type: "'-|' | '|-'", label: { zh: '单折角', en: 'Single elbow' } },
    { value: 'orthogonal', field: 'kind', type: "'orthogonal'", label: { zh: '正交折线', en: 'Orthogonal' } },
    { value: 'symmetric', field: 'bendAngle', type: 'number', label: { zh: '对称弯曲', en: 'Symmetric bend' } },
    { value: 'tangent', field: 'outAngle', type: 'number', label: { zh: '切线弯曲', en: 'Tangent bend' } },
  ],
  '@retikz/diagram#FlowLayoutRoute': [
    { value: 'smooth', field: 'kind', type: "'smooth'", label: { zh: '过点曲线', en: 'Through-point curve' } },
    { value: 'curve', field: 'kind', type: "'curve'", label: { zh: '二次贝塞尔', en: 'Quadratic Bezier' } },
    { value: 'cubic', field: 'kind', type: "'cubic'", label: { zh: '三次贝塞尔', en: 'Cubic Bezier' } },

    { value: 'straight', field: 'kind', type: "'straight'", label: { zh: '直线', en: 'Straight' } },
    { value: 'axis', field: 'kind', type: "'-|' | '|-'", label: { zh: '单折角', en: 'Single elbow' } },
    { value: 'orthogonal', field: 'kind', type: "'orthogonal'", label: { zh: '正交折线', en: 'Orthogonal' } },
    { value: 'symmetric', field: 'bendAngle', type: 'number', label: { zh: '对称弯曲', en: 'Symmetric bend' } },
    { value: 'tangent', field: 'outAngle', type: 'number', label: { zh: '切线弯曲', en: 'Tangent bend' } },
  ],

  '@retikz/graph-react#EntityProps': [
    { value: 'text', field: 'children', type: 'never', label: { zh: '文本属性', en: 'Text prop' } },
    { value: 'children', field: 'text', type: 'never', label: { zh: 'JSX 正文', en: 'JSX content' } },
  ],
  '@retikz/graph-react#RelationProps': [
    {
      value: 'route',
      field: 'children',
      type: 'never',
      and: [{ field: 'way', type: 'never' }],
      label: { zh: '持久化步骤', en: 'Route steps' },
    },
    {
      value: 'way',
      field: 'children',
      type: 'never',
      and: [{ field: 'route', type: 'never' }],
      label: { zh: 'Way 简写', en: 'Way shorthand' },
    },
    {
      value: 'children',
      field: 'route',
      type: 'never',
      and: [{ field: 'way', type: 'never' }],
      label: { zh: 'JSX 步骤或直连', en: 'JSX steps or direct connection' },
    },
  ],
  '@retikz/diagram-react#FlowLayoutProps': [
    {
      value: 'horizontal',
      field: 'containerWidth',
      type: 'never',
      label: { zh: '横向排列', en: 'Horizontal placement' },
    },
    { value: 'vertical', field: 'containerHeight', type: 'never', label: { zh: '纵向排列', en: 'Vertical placement' } },
    { value: 'grid', field: 'kind', type: '"grid"', label: { zh: '网格排列', en: 'Grid placement' } },
  ],
  '@retikz/layout-react#FlexLayoutItemProps': [
    { value: 'jsx', field: 'ir', type: 'never', label: { zh: 'JSX 子元素', en: 'JSX child' } },
    { value: 'ir', field: 'children', type: 'never', label: { zh: 'IR 子图形', en: 'IR child' } },
  ],
  '@retikz/layout-react#GridLayoutItemProps': [
    { value: 'jsx', field: 'ir', type: 'never', label: { zh: 'JSX 子元素', en: 'JSX child' } },
    { value: 'ir', field: 'children', type: 'never', label: { zh: 'IR 子图形', en: 'IR child' } },
  ],
  '@retikz/layout-react#OverlayLayoutItemProps': [
    {
      value: 'aligned-jsx',
      field: 'placement',
      required: false,
      and: [{ field: 'ir', type: 'never' }],
      label: { zh: '对齐 · JSX 子元素', en: 'Aligned · JSX child' },
    },
    {
      value: 'aligned-ir',
      field: 'placement',
      required: false,
      and: [{ field: 'children', type: 'never' }],
      label: { zh: '对齐 · IR 子图形', en: 'Aligned · IR child' },
    },
    {
      value: 'positioned-jsx',
      field: 'placement',
      required: true,
      and: [{ field: 'ir', type: 'never' }],
      label: { zh: '局部定位 · JSX 子元素', en: 'Positioned · JSX child' },
    },
    {
      value: 'positioned-ir',
      field: 'placement',
      required: true,
      and: [{ field: 'children', type: 'never' }],
      label: { zh: '局部定位 · IR 子图形', en: 'Positioned · IR child' },
    },
  ],
  '@retikz/layout-vanilla#InputOverlayLayoutItem': [
    { value: 'aligned', field: 'placement', required: false, label: { zh: '对齐', en: 'Aligned' } },
    { value: 'positioned', field: 'placement', required: true, label: { zh: '局部定位', en: 'Positioned' } },
  ],
  '@retikz/layout#IROverlayLayoutItem': [
    { value: 'aligned', field: 'placement', required: false, label: { zh: '对齐', en: 'Aligned' } },
    { value: 'positioned', field: 'placement', required: true, label: { zh: '局部定位', en: 'Positioned' } },
  ],
  '@retikz/layout#IRLayoutAxisSize': [
    { value: 'content', field: 'kind', type: '"content"', label: { zh: '内容尺寸', en: 'Content' } },
    { value: 'fixed', field: 'kind', type: '"fixed"', label: { zh: '固定尺寸', en: 'Fixed' } },
    { value: 'fill', field: 'kind', type: '"fill"', label: { zh: '填充空间', en: 'Fill' } },
  ],
  '@retikz/layout#IRGridTrackBreadth': [
    { value: 'fixed', field: 'kind', type: '"fixed"', label: { zh: '固定尺寸', en: 'Fixed' } },
    { value: 'content', field: 'kind', type: '"content"', label: { zh: '内容尺寸', en: 'Content' } },
    { value: 'fraction', field: 'kind', type: '"fraction"', label: { zh: '份额', en: 'Fraction' } },
  ],
  '@retikz/layout#IRGridTrack': [
    { value: 'fixed', field: 'kind', type: '"fixed"', label: { zh: '固定尺寸', en: 'Fixed' } },
    { value: 'content', field: 'kind', type: '"content"', label: { zh: '内容尺寸', en: 'Content' } },
    { value: 'fraction', field: 'kind', type: '"fraction"', label: { zh: '份额', en: 'Fraction' } },
    { value: 'minmax', field: 'kind', type: '"minmax"', label: { zh: '上下界', en: 'Minmax' } },
  ],
  '@retikz/layout#IROverlayPlacement': [
    { value: 'aligned', field: 'kind', type: '"aligned"', label: { zh: '对齐', en: 'Aligned' } },
    { value: 'positioned', field: 'kind', type: '"positioned"', label: { zh: '局部定位', en: 'Positioned' } },
  ],
  '@retikz/standard/presentation#LegendArtifact': [
    { value: 'items', field: 'kind', type: '"items"', label: { zh: '离散条目', en: 'Discrete items' } },
    { value: 'ramp', field: 'kind', type: '"ramp"', label: { zh: '连续样本', en: 'Continuous sample' } },
  ],
  '@retikz/standard-vanilla/shape#InputStar': [
    { value: 'radius', field: 'innerRadius', type: 'number', label: { zh: '内半径', en: 'Inner radius' } },
    { value: 'ratio', field: 'innerRatio', type: 'number', label: { zh: '内半径比例', en: 'Inner radius ratio' } },
  ],
  '@retikz/standard/shape#IRStar': [
    { value: 'radius', field: 'innerRadius', type: 'number', label: { zh: '内半径', en: 'Inner radius' } },
    { value: 'ratio', field: 'innerRatio', type: 'number', label: { zh: '内半径比例', en: 'Inner radius ratio' } },
  ],
  '@retikz/standard-vanilla/shape#InputPolygon': [
    { value: 'radius', field: 'radius', type: 'number', label: { zh: '外接半径', en: 'Circumradius' } },
    { value: 'side-length', field: 'sideLength', type: 'number', label: { zh: '边长', en: 'Side length' } },
  ],
  '@retikz/standard/shape#IRPolygon': [
    { value: 'radius', field: 'radius', type: 'number', label: { zh: '外接半径', en: 'Circumradius' } },
    { value: 'side-length', field: 'sideLength', type: 'number', label: { zh: '边长', en: 'Side length' } },
  ],
  '@retikz/standard-react/collection#ChainProps': [
    {
      value: 'items',
      field: 'items',
      required: true,
      label: { zh: '显式单元格', en: 'Explicit cells' },
    },
    {
      value: 'data',
      field: 'data',
      required: true,
      label: { zh: 'JSON 数据', en: 'JSON data' },
    },
    {
      value: 'skeleton',
      field: 'skeleton',
      required: true,
      label: { zh: '示意骨架', en: 'Skeleton' },
    },
    { value: 'children', field: 'children', type: 'ReactNode', label: { zh: 'JSX 子项', en: 'JSX children' } },
  ],
  '@retikz/standard-react/collection#ChainCellProps': [
    { value: 'text', field: 'text', type: 'string', label: { zh: '文本或空格', en: 'Text or empty cell' } },
    { value: 'drawable', field: 'text', type: 'never', label: { zh: '图形内容', en: 'Drawable content' } },
  ],
  '@retikz/standard-react/collection#MatrixCellProps': [
    { value: 'text', field: 'text', type: 'string', label: { zh: '文本或空格', en: 'Text or empty cell' } },
    { value: 'drawable', field: 'text', type: 'never', label: { zh: '图形内容', en: 'Drawable content' } },
  ],
  '@retikz/standard/collection#IRMatrixAxisIndex': [
    { value: 'automatic', field: 'start', type: 'number', label: { zh: '自动编号', en: 'Automatic numbering' } },
    { value: 'labels', field: 'start', type: 'never', label: { zh: '显式标号', en: 'Explicit labels' } },
  ],
  '@retikz/standard/collection#IRChain': [
    {
      value: 'items',
      field: 'items',
      required: true,
      label: { zh: '显式单元格', en: 'Explicit cells' },
    },
    {
      value: 'data',
      field: 'data',
      required: true,
      label: { zh: 'JSON 数据', en: 'JSON data' },
    },
    {
      value: 'skeleton',
      field: 'skeleton',
      required: true,
      label: { zh: '示意骨架', en: 'Skeleton' },
    },
  ],
  '@retikz/standard-vanilla/collection#InputChain': [
    {
      value: 'items',
      field: 'items',
      required: true,
      label: { zh: '显式单元格', en: 'Explicit cells' },
    },
    {
      value: 'data',
      field: 'data',
      required: true,
      label: { zh: 'JSON 数据', en: 'JSON data' },
    },
    {
      value: 'skeleton',
      field: 'skeleton',
      required: true,
      label: { zh: '示意骨架', en: 'Skeleton' },
    },
  ],
  '@retikz/standard/collection#IRMatrix': [
    {
      value: 'items',
      field: 'items',
      type: `Array<Array<string | IRCell>>`,
      label: { zh: '显式单元格', en: 'Explicit cells' },
    },
    {
      value: 'data',
      field: 'data',
      type: `NonNullable<input<typeof MatrixSchema>['data']>`,
      label: { zh: 'JSON 数据', en: 'JSON data' },
    },
    {
      value: 'skeleton',
      field: 'skeleton',
      type: `NonNullable<input<typeof MatrixSchema>['skeleton']>`,
      label: { zh: '示意骨架', en: 'Skeleton' },
    },
  ],
  '@retikz/standard-vanilla/collection#InputMatrix': [
    {
      value: 'items',
      field: 'items',
      type: `Array<Array<string | InputCell>>`,
      label: { zh: '显式单元格', en: 'Explicit cells' },
    },
    {
      value: 'data',
      field: 'data',
      type: `NonNullable<IRMatrix['data']>`,
      label: { zh: 'JSON 数据', en: 'JSON data' },
    },
    {
      value: 'skeleton',
      field: 'skeleton',
      type: `NonNullable<IRMatrix['skeleton']>`,
      label: { zh: '示意骨架', en: 'Skeleton' },
    },
  ],
  '@retikz/standard/collection#IRArrayIndexOptions': [
    { value: 'automatic', field: 'start', type: 'number', label: { zh: '自动编号', en: 'Automatic numbering' } },
    { value: 'labels', field: 'start', type: 'never', label: { zh: '显式标号', en: 'Explicit labels' } },
  ],
  '@retikz/standard/collection#IRMap': [
    {
      value: 'entries',
      field: 'entries',
      type: `Array<{
    key: string | IRCell;
    value: string | IRCell;
}>`,
      label: { zh: '显式单元格', en: 'Explicit cells' },
    },
    {
      value: 'data',
      field: 'data',
      type: "NonNullable<input<typeof MapSchema>['data']>",
      label: { zh: 'JSON 数据', en: 'JSON data' },
    },
    {
      value: 'skeleton',
      field: 'skeleton',
      type: "NonNullable<input<typeof MapSchema>['skeleton']>",
      label: { zh: '示意骨架', en: 'Skeleton' },
    },
  ],
  '@retikz/standard-vanilla/collection#InputMap': [
    {
      value: 'entries',
      field: 'entries',
      type: `Array<{
    key: string | InputCell;
    value: string | InputCell;
}>`,
      label: { zh: '显式单元格', en: 'Explicit cells' },
    },
    { value: 'data', field: 'data', type: "NonNullable<IRMap['data']>", label: { zh: 'JSON 数据', en: 'JSON data' } },
    {
      value: 'skeleton',
      field: 'skeleton',
      type: "NonNullable<IRMap['skeleton']>",
      label: { zh: '示意骨架', en: 'Skeleton' },
    },
  ],
  '@retikz/standard-react/collection#MapKeyProps': [
    { value: 'text', field: 'text', type: 'string', label: { zh: '文本或空格', en: 'Text or empty cell' } },
    { value: 'drawable', field: 'text', type: 'never', label: { zh: '图形内容', en: 'Drawable content' } },
  ],
  '@retikz/standard-react/collection#MapValueProps': [
    { value: 'text', field: 'text', type: 'string', label: { zh: '文本或空格', en: 'Text or empty cell' } },
    { value: 'drawable', field: 'text', type: 'never', label: { zh: '图形内容', en: 'Drawable content' } },
  ],
  '@retikz/standard-vanilla/collection#InputArray': [
    {
      value: 'items',
      field: 'items',
      type: `Array<string | InputCell<IRArrayCell>>`,
      label: { zh: '显式单元格', en: 'Explicit cells' },
    },
    { value: 'data', field: 'data', type: "NonNullable<IRArray['data']>", label: { zh: 'JSON 数据', en: 'JSON data' } },
    {
      value: 'skeleton',
      field: 'skeleton',
      type: "NonNullable<IRArray['skeleton']>",
      label: { zh: '示意骨架', en: 'Skeleton' },
    },
  ],
  '@retikz/standard-react/collection#ArrayItemProps': [
    { value: 'text', field: 'text', type: 'string', label: { zh: '文本或空格', en: 'Text or empty cell' } },
    { value: 'drawable', field: 'text', type: 'never', label: { zh: '图形内容', en: 'Drawable content' } },
  ],
  '@retikz/tex#MathJaxLowerTexState': [
    { value: 'loading', field: 'status', type: "'loading'", label: { zh: '初始化中', en: 'Loading' } },
    { value: 'ready', field: 'status', type: "'ready'", label: { zh: '就绪', en: 'Ready' } },
    { value: 'error', field: 'status', type: "'error'", label: { zh: '初始化失败', en: 'Initialization failure' } },
  ],
  '@retikz/tex#TexLoweringDiagnostic': [
    { value: 'engine-error', field: 'kind', type: "'engine-error'", label: { zh: '引擎失败', en: 'Engine failure' } },
    {
      value: 'mathjax-error',
      field: 'kind',
      type: "'mathjax-error'",
      label: { zh: '公式解析失败', en: 'Formula parsing failure' },
    },
    {
      value: 'unsupported-svg',
      field: 'kind',
      type: "'unsupported-svg'",
      label: { zh: '不支持的 SVG', en: 'Unsupported SVG' },
    },
    { value: 'malformed-svg', field: 'kind', type: "'malformed-svg'", label: { zh: '无效 SVG', en: 'Malformed SVG' } },
  ],
  '@retikz/react#LayoutProps': [
    { value: 'ir', field: 'ir', required: true, label: { zh: '完整 IR', en: 'Complete IR' } },
    { value: 'children', field: 'children', required: true, label: { zh: 'JSX 子元素', en: 'JSX children' } },
  ],
  '@retikz/react#NodeProps': nodeContentBranches,
  '@retikz/standard-react/presentation#FrameTitleProps': nodeContentBranches,
  '@retikz/standard-react/presentation#FrameDescriptionProps': nodeContentBranches,
  '@retikz/react#PathProps': [
    {
      value: 'definition-geometry',
      field: 'kind',
      required: true,
      label: { zh: '定义提供几何', en: 'Definition geometry' },
    },
    { value: 'children', field: 'children', required: true, label: { zh: 'JSX 子步骤', en: 'JSX steps' } },
  ],
  '@retikz/vanilla#InputPath': [
    { value: 'children', field: 'children', required: true, label: { zh: '显式步骤', en: 'Explicit steps' } },
    { value: 'way', field: 'way', required: true, label: { zh: '路径简写', en: 'Way shorthand' } },
  ],
  '@retikz/vanilla#InputScene': [
    { value: 'children', field: 'layers', type: 'never', label: { zh: '子节点', en: 'Children' } },
    { value: 'layers', field: 'layers', type: 'ReadonlyArray<InputLayer>', label: { zh: '分层', en: 'Layers' } },
  ],
  '@retikz/math#CurveSegment': [
    { value: 'line', field: 'kind', type: "'line'", label: { zh: '直线', en: 'Line' } },
    {
      value: 'quadratic',
      field: 'kind',
      type: "'quadraticBezier'",
      label: { zh: '二次贝塞尔', en: 'Quadratic Bézier' },
    },
    { value: 'cubic', field: 'kind', type: "'cubicBezier'", label: { zh: '三次贝塞尔', en: 'Cubic Bézier' } },
    { value: 'arc', field: 'kind', type: "'arc'", label: { zh: '圆弧', en: 'Circular arc' } },
    { value: 'ellipse-arc', field: 'kind', type: "'ellipseArc'", label: { zh: '椭圆弧', en: 'Elliptical arc' } },
  ],
  '@retikz/math#ContourCommand': [
    { value: 'move', field: 'kind', type: "'move'", label: { zh: '移动', en: 'Move' } },
    { value: 'line', field: 'kind', type: "'line'", label: { zh: '直线', en: 'Line' } },
    { value: 'arc', field: 'kind', type: "'arc'", label: { zh: '圆弧', en: 'Arc' } },
    { value: 'close', field: 'kind', type: "'close'", label: { zh: '闭合', en: 'Close' } },
  ],
  '@retikz/math#ContourSegment': [
    { value: 'line', field: 'kind', type: "'line'", label: { zh: '直线段', en: 'Line segment' } },
    { value: 'arc', field: 'kind', type: "'arc'", label: { zh: '圆弧段', en: 'Arc segment' } },
  ],
  '@retikz/react#FoldStepProps': [
    { value: 'two-segments', field: 'via', type: "'-|' | '|-'", label: { zh: '两段折线', en: 'Two segments' } },
    { value: 'three-segments', field: 'via', type: "'-|-' | '|-|'", label: { zh: '三段折线', en: 'Three segments' } },
  ],
  '@retikz/standard-react/collection#QueueProps': [
    { value: 'items', field: 'items', required: true, label: { zh: '显式单元格', en: 'Explicit cells' } },
    { value: 'data', field: 'data', required: true, label: { zh: 'JSON 数据', en: 'JSON data' } },
    { value: 'skeleton', field: 'skeleton', required: true, label: { zh: '示意骨架', en: 'Skeleton' } },
    { value: 'children', field: 'children', type: 'ReactNode', label: { zh: 'JSX 子项', en: 'JSX children' } },
  ],
  '@retikz/standard-react/collection#QueueItemProps': [
    { value: 'text', field: 'text', type: 'string', label: { zh: '文本或空格', en: 'Text or empty cell' } },
    { value: 'drawable', field: 'text', type: 'never', label: { zh: '图形内容', en: 'Drawable content' } },
  ],
  '@retikz/standard/collection#IRQueue': [
    { value: 'items', field: 'items', required: true, label: { zh: '显式单元格', en: 'Explicit cells' } },
    { value: 'data', field: 'data', required: true, label: { zh: 'JSON 数据', en: 'JSON data' } },
    { value: 'skeleton', field: 'skeleton', required: true, label: { zh: '示意骨架', en: 'Skeleton' } },
  ],
  '@retikz/standard-vanilla/collection#InputQueue': [
    {
      value: 'items',
      field: 'items',
      type: `Array<string | InputCell<IRCell>>`,
      label: { zh: '显式单元格', en: 'Explicit cells' },
    },
    { value: 'data', field: 'data', type: "NonNullable<IRQueue['data']>", label: { zh: 'JSON 数据', en: 'JSON data' } },
    {
      value: 'skeleton',
      field: 'skeleton',
      type: "NonNullable<IRQueue['skeleton']>",
      label: { zh: '示意骨架', en: 'Skeleton' },
    },
  ],
  '@retikz/standard-react/collection#StackProps': [
    { value: 'items', field: 'items', required: true, label: { zh: '显式单元格', en: 'Explicit cells' } },
    { value: 'data', field: 'data', required: true, label: { zh: 'JSON 数据', en: 'JSON data' } },
    { value: 'skeleton', field: 'skeleton', required: true, label: { zh: '示意骨架', en: 'Skeleton' } },
    { value: 'children', field: 'children', type: 'ReactNode', label: { zh: 'JSX 子项', en: 'JSX children' } },
  ],
  '@retikz/standard-react/collection#StackItemProps': [
    { value: 'text', field: 'text', type: 'string', label: { zh: '文本或空格', en: 'Text or empty cell' } },
    { value: 'drawable', field: 'text', type: 'never', label: { zh: '图形内容', en: 'Drawable content' } },
  ],
  '@retikz/standard/collection#IRStack': [
    { value: 'items', field: 'items', required: true, label: { zh: '显式单元格', en: 'Explicit cells' } },
    { value: 'data', field: 'data', required: true, label: { zh: 'JSON 数据', en: 'JSON data' } },
    { value: 'skeleton', field: 'skeleton', required: true, label: { zh: '示意骨架', en: 'Skeleton' } },
  ],
  '@retikz/standard-vanilla/collection#InputStack': [
    {
      value: 'items',
      field: 'items',
      type: `Array<string | InputCell<IRCell>>`,
      label: { zh: '显式单元格', en: 'Explicit cells' },
    },
    { value: 'data', field: 'data', type: "NonNullable<IRStack['data']>", label: { zh: 'JSON 数据', en: 'JSON data' } },
    {
      value: 'skeleton',
      field: 'skeleton',
      type: "NonNullable<IRStack['skeleton']>",
      label: { zh: '示意骨架', en: 'Skeleton' },
    },
  ],
  '@retikz/layout#LayoutArtifact': [
    { value: 'flex', field: 'kind', type: '"flex"', label: { zh: 'FlexLayout 产物', en: 'FlexLayout artifact' } },
    { value: 'grid', field: 'kind', type: '"grid"', label: { zh: 'GridLayout 产物', en: 'GridLayout artifact' } },
    {
      value: 'overlay',
      field: 'kind',
      type: '"overlay"',
      label: { zh: 'OverlayLayout 产物', en: 'OverlayLayout artifact' },
    },
  ],
};
