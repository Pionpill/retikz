import type { IRTextBlock } from '@retikz/core';
import {
  AnchorRefSchema,
  Side,
  BendStepSchema,
  PositionSchema,
  PathLabelSchema,
  ScopePropsSchema,
  SmoothStepSchema,
  TextBlockSchema,
} from '@retikz/core';
import {
  NonBlankStringSchema,
  NonNegativeIntegerSchema,
  NonNegativeNumberSchema,
  PositiveNumberSchema,
} from '@retikz/foundation';
import {
  EntityRoleSchema,
  EntitySchema,
  GraphRelationDefaultsSchema,
  GraphRuleSchema,
  GraphStatusSchema,
  GroupCaptionTextSchema,
  GroupSchema,
  RelationDirectionSchema,
  RelationKindSchema,
  RelationRoleSchema,
  RelationSchema,
} from '@retikz/graph';
import { GRID_LAYOUT_MAX_TRACKS_PER_AXIS } from '@retikz/layout';
import {
  array,
  boolean as zodBoolean,
  discriminatedUnion,
  enum as zodEnum,
  literal,
  record,
  strictObject,
  union,
  never,
} from 'zod';
import type { RefinementCtx, infer as ZodInfer } from 'zod';

import {
  DIAGRAM_NAMESPACE,
  DiagramDefaultsSchema,
  DiagramFrameSchema,
  DiagramPresentationSchema,
} from '../../../_diagram';
import {
  FlowEndpointOverlap,
  FLOW_TYPE,
  FlowDirection,
  FlowLayoutAlignment,
  FlowPlacementKind,
  FlowRoutingKind,
} from '../../shared';

const requireOverrides = (label: string) => ({
  message: `${label} must contain at least one override.`,
});

const FlowStraightRoutingSchema = strictObject({
  kind: literal(FlowRoutingKind.Straight).describe('Straight two-endpoint route intent.'),
});

/** 校验正交路由的转折位置比例与圆角半径 */
export const FlowOrthogonalRoutingSchema = strictObject({
  kind: literal(FlowRoutingKind.Orthogonal).describe('Axis-aligned route intent.'),
  turnPosition: literal([0.25, 0.5, 0.75])
    .optional()
    .describe(
      'Authored source-to-target gap fraction; inherits only orthogonal routing. Omission searches midpoint first, then quarter and three-quarter. Aligned endpoints stay straight; feedback uses the outer lane.',
    ),
  cornerRadius: NonNegativeNumberSchema.optional().describe(
    'Corner radius; omission inherits the ancestor axis-aligned routing or the selected layout Definition.',
  ),
});

const FlowHorizontalThenVerticalRoutingSchema = FlowOrthogonalRoutingSchema.omit({ turnPosition: true }).extend({
  kind: literal(FlowRoutingKind.HorizontalThenVertical).describe(
    'Horizontal then vertical single-elbow route; no obstacle avoidance.',
  ),
});

const FlowVerticalThenHorizontalRoutingSchema = FlowOrthogonalRoutingSchema.omit({ turnPosition: true }).extend({
  kind: literal(FlowRoutingKind.VerticalThenHorizontal).describe(
    'Vertical then horizontal single-elbow route; no obstacle avoidance.',
  ),
});

/** 校验可在 Flow 作用域继承的常规路由意图 */
export const FlowScopeRoutingSchema = discriminatedUnion('kind', [
  strictObject({
    kind: literal(FlowRoutingKind.Bend).describe(
      'Regular bend routing alongside straight and axis-aligned routes. Prefer this over manual curve controls; omitted side and angle search up to six candidates (left/right at 30, 45, 60 degrees) after inheritance. Nodes take priority, labels break ties; edge crossings and overlaps are not scored. No global obstacle avoidance guarantee.',
    ),
    bendDirection: BendStepSchema.shape.bendDirection.describe(
      'Explicit side relative to source-to-target; omission asks the layout to choose. Ignored when either tangent angle is present.',
    ),
    bendAngle: BendStepSchema.shape.bendAngle.describe(
      'Symmetric bend angle in (-180, 180). Explicit or inherited values are fixed, including zero and negative values; omission searches 30, 45 and 60 degrees. Ties prefer the smaller angle, then left. Ignored when either tangent angle is present.',
    ),
    outAngle: BendStepSchema.shape.outAngle,
    inAngle: BendStepSchema.shape.inAngle,
    looseness: BendStepSchema.shape.looseness,
  }),
  FlowStraightRoutingSchema,
  FlowOrthogonalRoutingSchema,
  FlowHorizontalThenVerticalRoutingSchema,
  FlowVerticalThenHorizontalRoutingSchema,
]).describe('Provider-neutral Flow relation routing intent.');

/** 校验关系专属的贝塞尔曲线路由，控制点需全部省略（自动求解）或完整提供 */
export const FlowBezierRoutingSchema = union([
  strictObject({ kind: literal(FlowRoutingKind.Curve) }),
  strictObject({
    kind: literal(FlowRoutingKind.Curve),
    control: PositionSchema.describe(
      'Explicit quadratic control in Flow root coordinates; subtract artifact drawing.origin when copying a control from an artifact.',
    ),
  }),
  strictObject({ kind: literal(FlowRoutingKind.Cubic), control1: never().optional(), control2: never().optional() }),
  strictObject({
    kind: literal(FlowRoutingKind.Cubic),
    control1: PositionSchema.describe(
      'Explicit source tangent control in Flow root coordinates; must accompany control2.',
    ),
    control2: PositionSchema.describe(
      'Explicit target tangent control in Flow root coordinates; must accompany control1.',
    ),
  }),
]).describe(
  'Prefer bend for simple routing. Omit all controls for bounded automatic Bezier avoidance; provide all controls for exact authoring. Controls are not waypoints. Reference collision checks do not guarantee final drawing safety.',
);

/** 校验关系专属的显式穿点样条路由 */
export const FlowSmoothRoutingSchema = strictObject({
  kind: literal(FlowRoutingKind.Smooth),
  points: SmoothStepSchema.shape.points.describe(
    'Ordered intermediate Core Targets in Flow root coordinates; the relation target is appended automatically. Prefer 2-3 points at direction changes. Node references must belong to this Flow; Layout ids are not targets. No automatic waypoint search or movement.',
  ),
  tension: SmoothStepSchema.shape.tension,
}).describe(
  'Explicit through-point curve. Prefer automatic bend, then quadratic, then cubic routing for avoidance; use smooth when intermediate passage positions are known. Smoothing may leave the waypoint corridor; inspect the rendered curve and labels.',
);

/** 校验关系路由，包含常规路由、贝塞尔控制及显式穿点曲线 */
export const FlowRoutingSchema = union([
  ...FlowScopeRoutingSchema.options,
  ...FlowBezierRoutingSchema.options,
  FlowSmoothRoutingSchema,
]);

const FlowLayoutIntentBaseSchema = strictObject({
  direction: zodEnum(FlowDirection).optional().describe('Primary direction for this Flow layout scope.'),
  nodeGap: NonNegativeNumberSchema.optional().describe('Minimum gap between peers in the same rank.'),
  rankGap: NonNegativeNumberSchema.optional().describe('Minimum gap between adjacent ranks.'),
});

/** 校验至少包含一项覆盖值的 Flow 方向与布局间距 */
export const FlowLayoutIntentSchema = FlowLayoutIntentBaseSchema.refine(
  value => Object.keys(value).length > 0,
  requireOverrides('Flow layout intent'),
).describe('Non-empty provider-neutral layout overrides for one Flow scope.');

const FlowEntityStyleFieldsSchema = EntitySchema.shape.style.unwrap().pick({
  color: true,
  textColor: true,
  fill: true,
  stroke: true,

  strokeWidth: true,

  opacity: true,
  shadow: true,
  blendMode: true,
  dashed: true,
  dotted: true,
  dashPattern: true,
  dashOffset: true,
  font: true,
});

const FlowEntityLayoutFieldsSchema = EntitySchema.shape.layout.unwrap().pick({
  textAlign: true,
  lineHeight: true,
  maxTextWidth: true,
  width: true,
  minimumSize: true,
  margin: true,
});

/** 校验至少包含一项 Graph 兼容视觉覆盖值的实体样式 */
export const FlowEntityStyleSchema = FlowEntityStyleFieldsSchema.refine(
  value => Object.keys(value).length > 0,
  requireOverrides('Flow Entity style'),
).describe('Non-empty Graph-compatible visual overrides for one Flow Entity.');

/** 校验至少包含一项尺寸、避碰外边距或文本布局覆盖值的实体布局 */
export const FlowEntityLayoutSchema = FlowEntityLayoutFieldsSchema.refine(
  value => Object.keys(value).length > 0,
  requireOverrides('Flow Entity layout'),
).describe('Non-empty size, collision-margin, and text-layout overrides for one Flow Entity.');

/** 校验至少包含一项 Graph 兼容路径样式覆盖值的关系样式 */
export const FlowRelationStyleSchema = strictObject({
  ...RelationSchema.shape.style.unwrap().shape,
})
  .refine(value => Object.keys(value).length > 0, requireOverrides('Flow Relation style'))
  .describe('Non-empty Graph-compatible path style overrides for one Flow Relation.');

/** 校验 Flow 布局间距的稀疏默认值（`nodeGap` 与 `rankGap`） */
export const FlowDefaultsLayoutSchema = FlowLayoutIntentBaseSchema.pick({ nodeGap: true, rankGap: true }).describe(
  'Sparse Flow layout spacing defaults without direction or routing.',
);

/** 校验 Flow 实体样式与布局的稀疏默认值 */
export const FlowDefaultsEntitySchema = strictObject({
  style: FlowEntityStyleFieldsSchema.optional().describe('Sparse Flow Entity style defaults.'),
  layout: FlowEntityLayoutFieldsSchema.optional().describe('Sparse Flow Entity layout defaults.'),
}).describe('Sparse Flow Entity defaults using the formal Flow Entity style and layout paths.');

/** 校验分组标题或描述的块级文本样式与排版默认值 */
export const FlowDefaultsGroupCaptionTextSchema = GroupCaptionTextSchema.omit({ text: true }).describe(
  'Sparse Graph Group caption text formatting defaults without content.',
);

/** 校验分组标题区排布与文本格式的稀疏默认值 */
export const FlowDefaultsGroupCaptionSchema = strictObject({
  side: GroupSchema.shape.caption.unwrap().shape.side,
  direction: GroupSchema.shape.caption.unwrap().shape.direction,
  itemGap: GroupSchema.shape.caption.unwrap().shape.itemGap,
  bodyGap: GroupSchema.shape.caption.unwrap().shape.bodyGap,
  title: FlowDefaultsGroupCaptionTextSchema.optional().describe('Optional Group caption title defaults.'),
  description: FlowDefaultsGroupCaptionTextSchema.optional().describe('Optional Group caption description defaults.'),
}).describe('Sparse Flow Group caption defaults without content.');

/** 校验分组外框外观与标题区的稀疏默认值 */
export const FlowDefaultsGroupSchema = strictObject({
  padding: GroupSchema.shape.padding.describe('Default Group Surface padding.'),
  background: GroupSchema.shape.background.describe('Default Group Surface background.'),
  border: GroupSchema.shape.border.describe('Default Group Surface border.'),
  cornerRadius: GroupSchema.shape.cornerRadius.describe('Default Group Surface corner radius.'),
  caption: FlowDefaultsGroupCaptionSchema.optional().describe('Optional Group caption arrangement and text defaults.'),
}).describe('Sparse Flow Group defaults without overflow or layout strategy.');

/** 校验同侧关系端点的落点策略，默认值为 `'allow'` */
export const FlowEndpointOverlapSchema = zodEnum(FlowEndpointOverlap)
  .describe(
    'allow permits coincident connection points; separate gives this endpoint its own equally spaced side slot. Does not prevent arrow shape overlap or route crossings.',
  )
  .default('allow');

/** 校验关系端点的稀疏默认配置 */
export const FlowEndpointDefaultsSchema = strictObject({ overlap: FlowEndpointOverlapSchema.unwrap().optional() });

/** 校验布局求解后已定位的关系端点目标（元素 `id` 及可选解析锚点） */
export const FlowEndpointTargetSchema = strictObject({
  id: NonBlankStringSchema.describe('Referenced Entity or Group id.'),
  anchor: AnchorRefSchema.optional().describe('Resolved Core anchor; omission retains natural boundary clipping.'),
});

/** 校验关系端点声明，支持 `id` 字符串简写或带互斥 `side`/`anchor` 约束的对象形式 */
export const FlowEndpointSchema = union([
  NonBlankStringSchema,
  strictObject({
    id: NonBlankStringSchema,
    anchor: never().optional(),
    side: zodEnum(Side)
      .optional()
      .describe(
        'Constrain the connection to this side; fraction remains automatic. Usually omit. Mutually exclusive with anchor.',
      ),
    overlap: FlowEndpointOverlapSchema.unwrap().optional(),
  }),
  strictObject({
    id: NonBlankStringSchema,
    side: never().optional(),
    anchor: AnchorRefSchema.describe(
      'Exact Core anchor. Last resort for precise positioning; never moved by automatic separation. Mutually exclusive with side.',
    ),
    overlap: FlowEndpointOverlapSchema.unwrap().optional(),
  }),
]);

/** 校验关系样式与两端连接属性的稀疏默认值 */
export const FlowDefaultsRelationSchema = strictObject({
  ...GraphRelationDefaultsSchema.shape,
  source: FlowEndpointDefaultsSchema.optional(),
  target: FlowEndpointDefaultsSchema.optional(),
}).describe('Sparse Flow Relation defaults using Graph-compatible style and root fields.');

/** 校验沿正式输入路径组织的布局、实体、分组与关系默认值 */
export const FlowDefaultsSchema = strictObject({
  layout: FlowDefaultsLayoutSchema.optional().describe('Optional Flow layout spacing defaults.'),
  entity: FlowDefaultsEntitySchema.optional().describe('Optional Flow Entity defaults.'),
  group: FlowDefaultsGroupSchema.optional().describe('Optional Flow Group defaults.'),
  relation: FlowDefaultsRelationSchema.optional().describe('Optional Flow Relation defaults.'),
}).describe('Sparse Flow defaults using the formal Flow Source paths.');

const hasFlowEntityText = (text: IRTextBlock): boolean => {
  if (typeof text === 'string') return text.trim().length > 0;

  return text.some(line => {
    if (typeof line === 'string') return line.trim().length > 0;
    if ('text' in line) return line.text.trim().length > 0;
    return line.segments.some(segment => ('text' in segment ? segment.text : segment.tex).trim().length > 0);
  });
};

const FlowEntityTextSchema = TextBlockSchema.refine(hasFlowEntityText, {
  message: 'Flow Entity text must contain at least one non-whitespace text or TeX segment.',
});

const FlowRelationLabelTextSchema = TextBlockSchema.refine(hasFlowEntityText, {
  message: 'Flow Relation label must contain at least one non-whitespace text or TeX segment.',
});

const FlowRelationLabelSchema = union([
  FlowRelationLabelTextSchema,
  PathLabelSchema.extend({ text: FlowRelationLabelTextSchema }),
]);

/** 校验将投影为单个 Graph 实体的 Flow 节点输入 */
export const FlowEntitySchema = strictObject({
  id: NonBlankStringSchema.describe('Flow-wide authored Entity identity.'),
  text: FlowEntityTextSchema.describe('Required Core TextBlock with at least one non-whitespace text or TeX segment.'),
  role: EntityRoleSchema.optional().describe('Open Graph Entity role; omission resolves to concept.'),
  kind: NonBlankStringSchema.optional().describe('Open stable kind within the selected Entity role.'),
  group: EntitySchema.shape.group.describe('Optional Graph visual color grouping identifier.'),
  status: GraphStatusSchema.optional().describe('Optional closed Graph semantic status.'),
  rank: NonNegativeIntegerSchema.optional().describe('Optional rank constraint within the nearest Flow scope.'),
  style: FlowEntityStyleSchema.optional().describe('Entity-local visual overrides.'),
  layout: FlowEntityLayoutSchema.optional().describe('Entity-local size, margin, and text-layout overrides.'),
}).describe('LLM-friendly Flow Entity projected to one Graph Entity.');

/** 校验通过子元素 `id` 列表组织成员并参与自动布局的可见 Flow 分组（排除变换、显式位置与局部命名空间） */
export const FlowGroupSchema = strictObject({
  ...GroupSchema.omit({
    namespace: true,
    type: true,
    children: true,
    transforms: true,
    position: true,
    localNamespace: true,
  }).shape,
  id: GroupSchema.shape.id.unwrap().describe('Flow-wide authored Group identity.'),
  rank: NonNegativeIntegerSchema.optional().describe('Optional rank constraint within the nearest Flow scope.'),
  layout: FlowLayoutIntentSchema.optional().describe('Layout overrides for this Group contents.'),
  routing: FlowScopeRoutingSchema.optional().describe('Routing default for Relations in this Group scope.'),
  children: array(NonBlankStringSchema).nonempty().describe('Non-empty ordered direct child identity references.'),
}).describe(
  'Graph Group surface with Flow identity, reference children and automatic layout; excludes transforms, position and localNamespace.',
);

const FlowLayoutBaseSchema = strictObject({
  id: NonBlankStringSchema.describe('Flow-wide authored Layout identity.'),
  excludeFromBounds: array(NonBlankStringSchema)
    .optional()
    .describe('Direct child ids excluded from this Layout bounds, without removing their local placement or drawing.'),
  rank: NonNegativeIntegerSchema.optional().describe('Optional rank constraint within the parent Flow scope.'),
  itemWidth: PositiveNumberSchema.or(literal('match-largest'))
    .optional()
    .describe(
      'Optional direct Entity visible-width strategy. Numeric values are fixed widths; match-largest uses this Layout scope natural maximum.',
    ),
  children: array(NonBlankStringSchema).nonempty().describe('Non-empty ordered direct child identity references.'),
});

const FlowLinearLayoutFieldsSchema = strictObject({
  containerHeight: literal('match-largest')
    .optional()
    .describe(
      'Equalize direct Group shell heights to their natural maximum in a left/right linear Layout. Shares spare height between children of a single vertical linear content layout while preserving Entity sizes; other content keeps natural placement.',
    ),
  containerWidth: literal('match-largest')
    .optional()
    .describe(
      'Equalize direct horizontal Layout or single-row Group widths to their natural maximum in an up/down linear Layout. Does not stretch descendants without itemWidth fill.',
    ),
  kind: literal(FlowPlacementKind.Linear).describe('One-dimensional placement discriminator.'),
  ...FlowLayoutBaseSchema.shape,
  itemWidth: PositiveNumberSchema.or(literal(['match-largest', 'fill']))
    .optional()
    .describe(
      'Direct Entity visible-width strategy: a number fixes width, match-largest equalizes natural widths, and fill shares positive free width over non-fixed Entities in a horizontal row receiving containerWidth allocation while preserving natural width differences.',
    ),
  direction: zodEnum(FlowDirection).describe('Required authored direction for direct children placement.'),
  gap: NonNegativeNumberSchema.optional().describe('Optional gap between direct children in user units.'),
  align: zodEnum(FlowLayoutAlignment)
    .optional()
    .describe('Optional cross-axis alignment; omission resolves to center.'),
}).describe('Invisible Flow Layout with author-controlled one-dimensional placement.');

const FlowLinearLayoutSchema = discriminatedUnion('direction', [
  FlowLinearLayoutFieldsSchema.extend({ direction: literal(['left', 'right']), containerWidth: never().optional() }),
  FlowLinearLayoutFieldsSchema.extend({
    direction: literal(['up', 'down']),
    containerHeight: never().optional(),
    itemWidth: PositiveNumberSchema.or(literal('match-largest')).optional(),
  }),
]);

const FlowGridPlacementSchema = strictObject({
  row: NonNegativeIntegerSchema.max(GRID_LAYOUT_MAX_TRACKS_PER_AXIS - 1).describe('Zero-based physical row index.'),
  column: NonNegativeIntegerSchema.max(GRID_LAYOUT_MAX_TRACKS_PER_AXIS - 1).describe(
    'Zero-based physical column index.',
  ),
});

const FlowGridPlacementMatrixSchema = array(array(NonBlankStringSchema.nullable()).max(GRID_LAYOUT_MAX_TRACKS_PER_AXIS))
  .max(GRID_LAYOUT_MAX_TRACKS_PER_AXIS)
  .describe(
    'Physical Grid rows. Each non-null cell references one direct child; row and column indices derive from array positions.',
  );

const FlowGridPlacementsSchema = FlowGridPlacementMatrixSchema.or(
  record(NonBlankStringSchema, FlowGridPlacementSchema).describe(
    'Direct-child Grid cells keyed by authored identity with explicit zero-based row and column indices.',
  ),
);

const FlowGridLayoutSchema = strictObject({
  kind: literal(FlowPlacementKind.Grid).describe('Shared row and column placement discriminator.'),
  ...FlowLayoutBaseSchema.shape,
  gap: NonNegativeNumberSchema.or(
    strictObject({
      row: NonNegativeNumberSchema.describe('Minimum row track gap.'),
      column: NonNegativeNumberSchema.describe('Minimum column track gap.'),
    }),
  )
    .optional()
    .describe(
      'Grid track gaps. A number applies to both axes; omission uses inherited nodeGap or physical-axis defaults.',
    ),
  reserveLabelSpace: zodBoolean()
    .optional()
    .describe('Whether measured relation labels expand their matching Grid track gap. Omission enables reservation.'),
  placements: FlowGridPlacementsSchema.describe(
    'Grid positions as a recommended row-major matrix or an id-keyed row and column mapping.',
  ),
});

const FlowLayoutBaseUnionSchema = discriminatedUnion('kind', [FlowLinearLayoutSchema, FlowGridLayoutSchema]);

const refineFlowLayout = (layout: ZodInfer<typeof FlowLayoutBaseUnionSchema>, context: RefinementCtx): void => {
  const excluded = new Set<string>();

  for (const [index, id] of (layout.excludeFromBounds ?? []).entries()) {
    if (excluded.has(id) || !layout.children.includes(id)) {
      context.addIssue({
        code: 'custom',
        path: ['excludeFromBounds', index],
        message: 'Excluded ids must be unique direct children.',
      });
    }

    excluded.add(id);
  }

  if (layout.children.every(id => excluded.has(id))) {
    context.addIssue({
      code: 'custom',
      path: ['excludeFromBounds'],
      message: 'At least one direct child must contribute to Layout bounds.',
    });
  }

  if (layout.kind !== FlowPlacementKind.Grid) return;

  const children = new Set(layout.children);
  if (Array.isArray(layout.placements)) {
    const placed = new Set<string>();

    for (const [row, cells] of layout.placements.entries()) {
      for (const [column, child] of cells.entries()) {
        if (child === null) continue;
        if (!children.has(child)) {
          context.addIssue({
            code: 'custom',
            path: ['placements', row, column],
            message: 'Grid cell must reference a direct child.',
          });
        }

        if (placed.has(child)) {
          context.addIssue({
            code: 'custom',
            path: ['placements', row, column],
            message: 'Grid child must appear in exactly one cell.',
          });
        }

        placed.add(child);
      }
    }

    for (const child of children) {
      if (!placed.has(child)) {
        context.addIssue({
          code: 'custom',
          path: ['placements'],
          message: `Direct child '${child}' requires a Grid cell.`,
        });
      }
    }

    return;
  }

  const occupied = new Set<string>();

  for (const [child, cell] of Object.entries(layout.placements)) {
    if (!children.has(child)) {
      context.addIssue({
        code: 'custom',
        path: ['placements', child],
        message: 'Grid cell must reference a direct child.',
      });
    }

    const coordinate = `${cell.row}:${cell.column}`;
    if (occupied.has(coordinate)) {
      context.addIssue({
        code: 'custom',
        path: ['placements', child],
        message: 'Grid cells must not overlap.',
      });
    }

    occupied.add(coordinate);
  }

  for (const child of children) {
    if (!Object.hasOwn(layout.placements, child)) {
      context.addIssue({
        code: 'custom',
        path: ['placements', child],
        message: 'Every direct child requires a placement.',
      });
    }
  }
};

/** 校验采用显式线性或网格排布的不可见 Flow 容器 */
export const FlowLayoutSchema = FlowLayoutBaseUnionSchema.superRefine(refineFlowLayout).describe(
  'Invisible Flow Layout with explicit linear or grid placement.',
);

/** 校验根级有向端点关系及其标签、样式与路由覆盖 */
export const FlowRelationSchema = strictObject({
  source: FlowEndpointSchema.describe('Source Entity or Group with optional connection constraints.'),
  target: FlowEndpointSchema.describe('Target Entity or Group with optional connection constraints.'),
  label: FlowRelationLabelSchema.optional().describe(
    'Optional compact Core TextBlock or complete PathLabel; full objects preserve Core geometry and appearance, including position, sloped, interruption and gap.',
  ),
  role: RelationRoleSchema.optional().describe('Open Graph Relation role; omission resolves to flow.'),
  kind: RelationKindSchema.optional().describe('Open stable kind within the selected Relation role.'),
  status: GraphStatusSchema.optional().describe('Optional closed Graph semantic status.'),
  direction: RelationDirectionSchema.optional().describe('Optional semantic direction overriding the Graph role.'),
  group: RelationSchema.shape.group.describe('Optional Graph Relation color grouping identifier.'),
  style: FlowRelationStyleSchema.optional().describe('Relation-local path style overrides.'),
  sourceMarker: RelationSchema.shape.sourceMarker.describe('Source marker appearance fields.'),
  targetMarker: RelationSchema.shape.targetMarker.describe('Target marker appearance fields.'),
  labelTextForeground: RelationSchema.shape.labelTextForeground.describe('Relation label text color.'),
  labelFont: RelationSchema.shape.labelFont.describe('Relation label font.'),
  labelOpacity: RelationSchema.shape.labelOpacity.describe('Relation label opacity.'),
  routing: FlowRoutingSchema.optional().describe('Relation-local routing override.'),
}).describe('Ordered root Flow Relation between authored element identities.');

/** 校验完整的 Flow 流程图输入（包含实体目录、分组目录、布局容器目录、根级关系与层级引用） */
export const FlowDiagramSchema = strictObject({
  type: literal(FLOW_TYPE).describe('Flow Diagram Source discriminator.'),
  namespace: literal(DIAGRAM_NAMESPACE).describe('Diagram semantic element namespace.'),
  ...ScopePropsSchema.shape,
  presentation: DiagramPresentationSchema.optional().describe('Optional complete Diagram Presentation.'),
  frame: DiagramFrameSchema.optional().describe('Optional Diagram Frame overrides.'),
  defaultDiagram: DiagramDefaultsSchema.optional().describe('Optional Diagram Source defaults.'),
  defaultFlow: FlowDefaultsSchema.optional().describe('Optional Flow Source defaults.'),
  graphRules: array(GraphRuleSchema)
    .optional()
    .describe('Optional ordered Graph rules for Flow-materialized Entities and Relations.'),
  layout: FlowLayoutIntentSchema.optional().describe('Root Flow layout overrides.'),
  routing: FlowScopeRoutingSchema.optional().describe('Root Flow relation routing default.'),
  entities: array(FlowEntitySchema).nonempty().describe('Non-empty flat Flow Entity declaration catalog.'),
  groups: array(FlowGroupSchema)
    .default([])
    .describe('Flat Flow Group declaration catalog; defaults to an empty array.'),
  layouts: array(FlowLayoutSchema)
    .default([])
    .describe('Flat Flow Layout declaration catalog; defaults to an empty array.'),
  relations: array(FlowRelationSchema).nonempty().optional().describe('Optional non-empty root relation collection.'),
  children: array(NonBlankStringSchema)
    .nonempty()
    .describe('Non-empty ordered direct child references of the Flow root.'),
}).describe('LLM-first Flow Diagram Source without derived geometry.');
