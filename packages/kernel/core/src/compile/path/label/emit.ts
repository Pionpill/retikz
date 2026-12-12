import type { CurveSegmentSample, Position } from '@retikz/math';

import type { GroupPrimitive, PathDefinitionLabel, ScenePrimitive, TextPrimitive } from '../../../contract';
import { combineOpacity } from '../../../resolve';
import type { IRPosition } from '../../../schemas';
import { emitTextBlock } from '../../text';
import type { CompiledTextBlockLayout } from '../../text';
import { layoutPathLabel } from './layout';
import type { CompiledPathLabelLayout, PathLabelContext } from './types';

/** 尚未放置与舍入的标签局部内容 */
export type PathLabelContent = Array<TextPrimitive | GroupPrimitive>;

/** 局部标签内容的原点坐标 */
const LOCAL_LABEL_ORIGIN: Position = [0, 0];

const identityRound = (value: number): number => value;

/** 在原点产生可复用的文本和公式内容，保留未舍入坐标；局部裁区按当前精度登记 */
export const emitPathLabelContent = (
  canon: PathDefinitionLabel,
  block: CompiledTextBlockLayout,
  hostOpacity: number | undefined,
  registerClipPath?: PathLabelContext['registerClipPath'],
  round: (value: number) => number = identityRound,
): PathLabelContent =>
  emitTextBlock(
    block,
    {
      lines: canon.text.lines,
      color: canon.text.color,
      opacity: combineOpacity(canon.opacity, hostOpacity),
      textAlign: canon.text.textAlign,
    },
    LOCAL_LABEL_ORIGIN,
    {
      round: identityRound,
      registerClipPath:
        registerClipPath === undefined
          ? undefined
          : path =>
              registerClipPath({
                ...path,
                commands: path.commands.map(command =>
                  'to' in command ? { ...command, to: [round(command.to[0]), round(command.to[1])] } : command,
                ),
              }),
    },
  );

/** 将单个局部文本或公式图元平移并按场景精度舍入 */
const placePathLabelItem = (
  primitive: TextPrimitive | GroupPrimitive,
  dx: number,
  dy: number,
  round: (value: number) => number,
): TextPrimitive | GroupPrimitive => {
  if (primitive.type === 'text')
    return {
      ...primitive,
      x: round(dx + primitive.x),
      y: round(dy + primitive.y),
      lineHeight: round(primitive.lineHeight),
      measuredWidth: round(primitive.measuredWidth),
      measuredHeight: round(primitive.measuredHeight),
    };
  if (primitive.clipRef !== undefined)
    return {
      type: 'group',
      transforms: [{ kind: 'translate', x: round(dx), y: round(dy) }],
      children: [
        {
          ...primitive,
          children: primitive.children.map(child =>
            child.type === 'text' || child.type === 'group' ? placePathLabelItem(child, 0, 0, round) : child,
          ),
        },
      ],
    };
  return {
    ...primitive,
    transforms: primitive.transforms?.map(transform =>
      transform.kind === 'translate'
        ? { ...transform, x: round(dx + transform.x), y: round(dy + transform.y) }
        : transform,
    ),
  };
};

/** 将局部内容移到当前标签位置，保持顶层文本和公式图元的既有结构 */
export const placePathLabelContent = (
  content: PathLabelContent,
  placement: Omit<CompiledPathLabelLayout, 'block'>,
  round: (value: number) => number,
): ScenePrimitive => {
  const { left, top, transforms } = placement;
  const children = content.map(primitive => placePathLabelItem(primitive, left, top, round));
  return transforms === undefined
    ? children.length === 1
      ? children[0]
      : { type: 'group', children }
    : { type: 'group', transforms, children };
};

/** 将路径标签布局转为图元，供路径与边界标签共同消费 */
export const emitLabelPrimitive = (
  canon: PathDefinitionLabel,
  sample: CurveSegmentSample,
  context: PathLabelContext,
): { primitive: ScenePrimitive; boundsPoints: Array<IRPosition> } => {
  const layout = layoutPathLabel(canon, sample, context);
  return {
    primitive: placePathLabelContent(
      emitPathLabelContent(canon, layout.block, context.hostOpacity, context.registerClipPath, context.round),
      layout,
      context.round,
    ),
    boundsPoints: layout.boundsPoints,
  };
};
