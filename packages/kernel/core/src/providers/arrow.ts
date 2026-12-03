import type { ArrowDefinition, MarkEmitContext, ScenePrimitive } from '../contract';
import { defineArrow } from '../contract';
import { RetikzCoreError, RetikzCoreErrorCode } from '../error';
import { BuiltinArrowShape } from '../schemas';
import { createProviderRegistry } from './registry';

/** 构造实心闭合箭头路径，填充色取自 `context.fill` */
const filledPath = (context: MarkEmitContext, points: ReadonlyArray<[number, number]>): ScenePrimitive => ({
  type: 'path',
  commands: [
    { kind: 'move', to: points[0] },
    ...points.slice(1).map((p): { kind: 'line'; to: [number, number] } => ({ kind: 'line', to: p })),
    { kind: 'close' },
  ],
  fill: context.fill,
  stroke: context.stroke,
  strokeWidth: context.strokeWidth,
  fillOpacity: context.fillOpacity,
  strokeOpacity: context.strokeOpacity,
  blendMode: context.blendMode,
  shadow: context.shadow,
  fillRule: context.fillRule,
  dashPattern: context.dashPattern,
  dashOffset: context.dashOffset,
  lineCap: context.lineCap,
  lineJoin: context.lineJoin,
});

/** 实心三角箭头：基础线接触点在 marker 左边界 */
const normalArrow = defineArrow({
  name: BuiltinArrowShape.Normal,
  backX: 0,
  lineContactX: 0,
  emit: context => [
    filledPath(context, [
      [0, 0],
      [10, 5],
      [0, 10],
    ]),
  ],
});

/** 构造空心箭头轮廓，描边继承当前路径的颜色与宽度 */
const hollowPath = (context: MarkEmitContext, points: ReadonlyArray<[number, number]>): ScenePrimitive => ({
  type: 'path',
  commands: [
    { kind: 'move', to: points[0] },
    ...points.slice(1).map((p): { kind: 'line'; to: [number, number] } => ({ kind: 'line', to: p })),
    { kind: 'close' },
  ],
  fill: context.fill,
  stroke: context.stroke,
  strokeWidth: context.strokeWidth,
  fillOpacity: context.fillOpacity,
  strokeOpacity: context.strokeOpacity,
  blendMode: context.blendMode,
  shadow: context.shadow,
  fillRule: context.fillRule,
  lineJoin: context.lineJoin ?? 'miter',
  dashPattern: context.dashPattern,
  dashOffset: context.dashOffset,
  lineCap: context.lineCap,
});

/** Core 内置空心三角箭头，描边继承当前路径的颜色与宽度 */
const openArrow = defineArrow({
  name: BuiltinArrowShape.Open,
  hollow: true,
  backX: 1,
  lineContactX: 1,
  tipX: 9,
  emit: context => [
    hollowPath(context, [
      [1, 1],
      [9, 5],
      [1, 9],
    ]),
  ],
});

/** 实心燕尾（stealth）箭头，线接触点设在倒钩内凹处 */
const stealthArrow = defineArrow({
  name: BuiltinArrowShape.Stealth,
  backX: 0,
  lineContactX: 3,
  emit: context => [
    filledPath(context, [
      [0, 0],
      [10, 5],
      [0, 10],
      [3, 5],
    ]),
  ],
});

/** Core 内置空心 stealth 箭头，保留实心 stealth 的倒钩轮廓 */
const openStealthArrow = defineArrow({
  name: BuiltinArrowShape.OpenStealth,
  hollow: true,
  backX: 1,
  lineContactX: 3,
  tipX: 9,
  emit: context => [
    hollowPath(context, [
      [1, 1],
      [9, 5],
      [1, 9],
      [3, 5],
    ]),
  ],
});

/** Core 内置实心圆点箭头 */
const circleArrow = defineArrow({
  name: BuiltinArrowShape.Circle,
  backX: 0,
  lineContactX: 0,
  emit: context => [
    {
      type: 'ellipse',
      cx: 5,
      cy: 5,
      rx: 5,
      ry: 5,
      fill: context.fill,
      stroke: context.stroke,
      strokeWidth: context.strokeWidth,
      fillOpacity: context.fillOpacity,
      strokeOpacity: context.strokeOpacity,
      blendMode: context.blendMode,
      shadow: context.shadow,
      dashPattern: context.dashPattern,
      dashOffset: context.dashOffset,
      lineCap: context.lineCap,
      lineJoin: context.lineJoin,
    },
  ],
});

/** Core 内置空心圆点箭头，描边继承当前路径颜色与宽度 */
const openCircleArrow = defineArrow({
  name: BuiltinArrowShape.OpenCircle,
  hollow: true,
  backX: 0.75,
  lineContactX: 0.75,
  emit: context => [
    {
      type: 'ellipse',
      cx: 5,
      cy: 5,
      rx: 4.25,
      ry: 4.25,
      fill: context.fill,
      stroke: context.stroke,
      strokeWidth: context.strokeWidth,
      fillOpacity: context.fillOpacity,
      strokeOpacity: context.strokeOpacity,
      blendMode: context.blendMode,
      shadow: context.shadow,
      dashPattern: context.dashPattern,
      dashOffset: context.dashOffset,
      lineCap: context.lineCap,
      lineJoin: context.lineJoin,
    },
  ],
});

/** 内置基础箭头注册项；与 `CompileOptions.arrows` 合并时复用统一注册和重复键诊断 */
export const BUILTIN_ARROWS: ReadonlyMap<string, ArrowDefinition> = new Map([
  [normalArrow.name, normalArrow],
  [openArrow.name, openArrow],
  [stealthArrow.name, stealthArrow],
  [openStealthArrow.name, openStealthArrow],
  [circleArrow.name, circleArrow],
  [openCircleArrow.name, openCircleArrow],
]);

const ARROW_GEOMETRY_BASE_SIZE = 10;

/** 检查箭头定义的几何数值，以及后缘、接触点、尖端的先后关系 */
const assertFiniteArrowGeometry = (shape: string, definition: ArrowDefinition): void => {
  if (!Number.isFinite(definition.backX)) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.ContractViolation,
      `Arrow '${shape}' has a non-finite backX (${String(definition.backX)}); it must be a finite number.`,
    );
  }

  if (!Number.isFinite(definition.lineContactX)) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.ContractViolation,
      `Arrow '${shape}' has a non-finite lineContactX (${String(definition.lineContactX)}); it must be a finite number.`,
    );
  }

  if (definition.baseSize !== undefined && (!Number.isFinite(definition.baseSize) || definition.baseSize <= 0)) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.ContractViolation,
      `Arrow '${shape}' has an invalid baseSize (${String(definition.baseSize)}); it must be a finite number greater than 0.`,
    );
  }

  if (definition.tipX !== undefined && !Number.isFinite(definition.tipX)) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.ContractViolation,
      `Arrow '${shape}' has a non-finite tipX (${String(definition.tipX)}); it must be a finite number.`,
    );
  }

  if (definition.outerInset !== undefined && !Number.isFinite(definition.outerInset)) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.ContractViolation,
      `Arrow '${shape}' has a non-finite outerInset (${String(definition.outerInset)}); it must be a finite number.`,
    );
  }

  const tipX = definition.tipX ?? definition.baseSize ?? ARROW_GEOMETRY_BASE_SIZE;
  if (definition.backX > definition.lineContactX || definition.lineContactX > tipX) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.ContractViolation,
      `Arrow '${shape}' geometry must satisfy backX <= lineContactX <= tipX; received ${String(definition.backX)} <= ${String(definition.lineContactX)} <= ${String(tipX)}.`,
    );
  }
};

/**
 * 构建箭头定义注册表（内置箭头先注册，自定义箭头后注册）
 * @param arrows 可选的自定义箭头定义列表
 * @returns 按名称索引的只读箭头注册表
 * @throws 自定义箭头几何参数无效、与内置箭头重名或彼此重名时抛出 `RetikzCoreError`
 */
export const resolveArrowRegistry = (arrows?: ReadonlyArray<ArrowDefinition>): ReadonlyMap<string, ArrowDefinition> =>
  createProviderRegistry({
    capability: 'arrow',
    builtins: BUILTIN_ARROWS,
    custom: arrows,
    keyOf: definition => {
      assertFiniteArrowGeometry(definition.name, definition);
      return definition.name;
    },
  });
