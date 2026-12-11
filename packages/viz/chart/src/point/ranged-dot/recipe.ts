import type { JsonObject } from '@retikz/foundation';
import type { IRPlotGuide } from '@retikz/plot';
import { PlotGuide, BuiltinPlotScale } from '@retikz/plot';

import { defineChartRecipe } from '../../_chart/contract';
import type { ChartRecipeDefinition, ChartRecipeResolveContext } from '../../_chart/contract';
import type { ChartEncodingFieldConsumer } from '../../_chart/resolve';
import {
  chartAxisGuidesOf,
  chartCartesian2DOf,
  chartRecipeId,
  chartSlotsOf,
  chartSpatialResolutionOf,
  resolveChartGuideDefaults,
  resolveChartEncodingMappings,
} from '../../_chart/resolve';
import { pointPositionFieldConsumersOf, resolvePointScaleDefaults } from '../_shared';
import { ChartType } from '../constants';
import { rangedDotMarkDefinition, resolveRangedDotMarkGroup } from './mark';
import type { IRRangedDotChart } from './schema';
import { RangedDotChartSchema } from './schema';

/** Ranged Dot exact schema、调度与消费检查共用的 encoding 顺序 */
const rangedDotChartEncodingSlots = ['category', 'start', 'end', 'color', 'row', 'column', 'facet'] as const;

const markPropertySlots = ['point', 'startPoint', 'endPoint', 'range'] as const;

const propertySlots = [...markPropertySlots, 'domainPadding', 'autoPadding'] as const;

const xScaleName = chartRecipeId(ChartType.RangedDot, 'scale.x');

const yScaleName = chartRecipeId(ChartType.RangedDot, 'scale.y');

const colorScaleName = chartRecipeId(ChartType.RangedDot, 'scale.color');

const [xConsumer, yConsumer] = pointPositionFieldConsumersOf(ChartType.RangedDot);

type RangedDotEncodingSlot = (typeof rangedDotChartEncodingSlots)[number];

const fieldConsumers: ReadonlyArray<ChartEncodingFieldConsumer<RangedDotEncodingSlot>> = [
  {
    ...yConsumer,
    slot: 'category',
    scale: {
      family: 'position',
      positionRole: 'y',
      recipeFallback: { name: yScaleName, type: BuiltinPlotScale.Point },
    },
  },
  {
    ...xConsumer,
    slot: 'start',
    scale: {
      family: 'position',
      positionRole: 'x',
      recipeFallback: { name: xScaleName, type: BuiltinPlotScale.Linear },
    },
  },
  {
    ...xConsumer,
    slot: 'end',
    scale: {
      family: 'position',
      positionRole: 'x',
      recipeFallback: { name: xScaleName, type: BuiltinPlotScale.Linear },
    },
  },
  {
    slot: 'color',
    scale: {
      family: 'channel',
      type: BuiltinPlotScale.Ordinal,
      recipeFallback: { name: colorScaleName, type: BuiltinPlotScale.Ordinal },
    },
  },
];

const withColorFallback = (encodings: JsonObject): JsonObject => {
  if (!Object.hasOwn(encodings, 'color')) return encodings;

  const value = encodings.color;
  if (typeof value === 'string') return { ...encodings, color: { field: value, scale: colorScaleName } };

  const mapping = value as JsonObject;

  return typeof mapping.scale === 'string' ? encodings : { ...encodings, color: { ...mapping, scale: colorScaleName } };
};

/** Ranged Dot Chart 内建 recipe Definition */
export const rangedDotChartDefinition: ChartRecipeDefinition<IRRangedDotChart> = defineChartRecipe({
  chartType: ChartType.RangedDot,
  encodingSlots: rangedDotChartEncodingSlots,
  schema: RangedDotChartSchema,
  consumes: { encodings: rangedDotChartEncodingSlots, properties: propertySlots },
  marks: [
    {
      definition: rangedDotMarkDefinition,
      inherit: { encodings: ['category', 'start', 'end', 'color'], properties: [...markPropertySlots, 'autoPadding'] },
    },
  ],
  resolveEncodings: context => {
    const resolution = resolveChartEncodingMappings(context, rangedDotChartEncodingSlots, fieldConsumers);
    const encodings = withColorFallback(resolution.encodings);
    const spatial = chartSpatialResolutionOf(ChartType.RangedDot, {
      row: context.encodings.row,
      column: context.encodings.column,
      facet: context.encodings.facet,
    });

    return { ...resolution, encodings, ...(spatial === undefined ? {} : { spatial }) };
  },
  resolve: (context: ChartRecipeResolveContext) => {
    const slots = chartSlotsOf(context);
    const hasColor = Object.hasOwn(slots.encodings, 'color');
    const cartesian = chartCartesian2DOf(ChartType.RangedDot);
    const scales = [
      { value: cartesian.scales[0], replaceable: true },
      { value: { type: BuiltinPlotScale.Point, name: yScaleName }, replaceable: true },
      ...(hasColor ? [{ value: { type: BuiltinPlotScale.Ordinal, name: colorScaleName }, replaceable: true }] : []),
    ];
    const guides: Array<IRPlotGuide> = [
      ...chartAxisGuidesOf(),
      ...(hasColor ? [{ type: PlotGuide.Legend, channel: 'color' } as const] : []),
    ];

    return {
      scaffold: {
        scales,
        spatial: { coordinate: cartesian.coordinate, replaceable: true },
        guides: { value: guides, replaceable: true },
      },
      semanticMarks: [
        { kind: ChartType.RangedDot, plotMarks: resolveRangedDotMarkGroup(slots.encodings, slots.properties) },
      ],
    };
  },
  resolveScaleDefaults: resolvePointScaleDefaults,
  resolveGuideDefaults: resolveChartGuideDefaults,
});
