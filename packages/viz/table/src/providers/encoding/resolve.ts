import type { IRDataScalarValue } from '@retikz/data';

import type {
  AnyCellVisualScaleDefinition,
  CellVisualScaleResolution,
  CellVisualScaleResolveContext,
} from '../../contract';
import { RetikzTableError } from '../../error';
import type { IRTableVisualScaleRef } from '../../schemas';
import { deepFreeze } from '../../shared';
import { requireCellVisualScaleDefinition } from './registry';

/** 包内解析单次视觉比例尺的输入参数 */
type InputCellVisualScaleResolution = Readonly<{
  /** 视觉编码引用的比例尺名称与选项 */
  ref: IRTableVisualScaleRef;
  /** 视觉编码选择器命中的非空原始标量值列表 */
  values: ReadonlyArray<IRDataScalarValue>;
  /** 同次编译解析出的样式调色板上下文 */
  context: CellVisualScaleResolveContext;
  /** 合并内置与自定义定义后的比例尺注册表 */
  registry: ReadonlyMap<string, AnyCellVisualScaleDefinition>;
}>;

/** 校验视觉比例尺解析结果的结构不变量，并为求值函数添加确定性守卫 */
const guardResolution = (name: string, resolution: CellVisualScaleResolution): CellVisualScaleResolution => {
  const domain = [...resolution.domain];
  const range = [...resolution.range];
  if (range.length === 0) throw new RetikzTableError(`table: visual scale "${name}" range must be non-empty`);

  const edges = resolution.edges === undefined ? undefined : [...resolution.edges];
  if (edges?.some((edge, index) => !Number.isFinite(edge) || (index > 0 && edge <= edges[index - 1]))) {
    throw new RetikzTableError(`table: visual scale "${name}" edges must be finite and strictly increasing`);
  }
  const legendForm = resolution.legendForm;

  if (legendForm === 'ramp') {
    if (domain.length !== 2 || range.length !== 2 || edges !== undefined) {
      throw new RetikzTableError(
        `table: visual scale "${name}" ramp requires two domain and range endpoints without edges`,
      );
    }
  } else if (edges === undefined) {
    if (domain.length !== range.length) {
      throw new RetikzTableError(`table: visual scale "${name}" swatch domain and range must have equal lengths`);
    }
  } else if (
    range.length !== edges.length + 1 ||
    domain.length !== edges.length ||
    domain.some((value, index) => typeof value !== 'number' || value !== edges[index])
  ) {
    throw new RetikzTableError(`table: visual scale "${name}" threshold swatch domain, range, and edges differ`);
  }

  const evaluator = resolution.of;
  const observed = new Map<IRDataScalarValue, string | undefined>();

  const guardedOf = (value: IRDataScalarValue): string | undefined => {
    const color = evaluator(value);
    if (observed.has(value) && observed.get(value) !== color) {
      throw new RetikzTableError(
        `table: visual scale "${name}" evaluator must be deterministic for repeated scalar values`,
      );
    }

    observed.set(value, color);

    return color;
  };

  return deepFreeze({
    of: guardedOf,
    legendForm,
    domain,
    range,
    ...(edges === undefined ? {} : { edges }),
  });
};

/**
 * 解析单元格视觉比例尺并校验选项、结果结构与求值确定性
 *
 * @param input 视觉比例尺引用、命中标量值、调色板上下文与注册表
 * @returns 已冻结的比例尺解析结果；当比例尺因输入不足返回 `undefined` 时透传 `undefined`
 * @throws {RetikzTableError} 当比例尺未注册或返回结果违反图例与映射不变量时抛出
 */
export const resolveCellVisualScale = (
  input: InputCellVisualScaleResolution,
): CellVisualScaleResolution | undefined => {
  const definition = requireCellVisualScaleDefinition(input.ref.name, input.registry);
  const parsedOptions = definition.optionsSchema.parse(input.ref.options ?? {});
  const options = deepFreeze(parsedOptions);
  const resolution = definition.resolve(
    options as never,
    deepFreeze([...input.values]),
    deepFreeze(structuredClone(input.context)),
  );

  return resolution === undefined ? undefined : guardResolution(definition.name, resolution);
};
