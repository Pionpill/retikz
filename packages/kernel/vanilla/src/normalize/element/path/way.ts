import type {
  IRArcStep,
  IRAxisLineStep,
  IRAxisLineTarget,
  IRBendStep,
  IRCirclePathStep,
  IRControlPoint,
  IRCubicStep,
  IRCurveStep,
  IREllipsePathStep,
  IRFoldStep,
  IRLineStep,
  IRMoveStep,
  IRStep,
  IRStepAnisotropicRadius,
  IRStepLabel,
  IRStepRadius,
  IRTarget,
} from '@retikz/core';

import { RetikzVanillaError, RetikzVanillaErrorCode } from '../../../error';
import { parseAxisLineTarget, parseTargetSugar } from './target';

/**
 * 路径 `way` 简写数组使用的关键字常量
 * @description `Cycle` 表示闭合回起点；`Hv`、`Vh`、`Hvh`、`Vhv` 表示两段或三段正交折线；`Relative` 与 `Accumulate` 用于区分非累积与累积相对偏移项（请始终通过 `DrawWay.*` 引用，不要硬编码底层字符串）
 */
export const DrawWay = {
  /** 闭合回当前子路径起点（对应 TikZ `cycle` / SVG `Z`） */
  Cycle: 'retikz-keyword_cycle',
  /** 两段正交折线：先水平后垂直（TikZ `-|`） */
  Hv: '-|',
  /** 两段正交折线：先垂直后水平（TikZ `|-`） */
  Vh: '|-',
  /** 三段正交折线：水平、垂直、水平 */
  Hvh: '-|-',
  /** 三段正交折线：垂直、水平、垂直 */
  Vhv: '|-|',
  /** 非累积相对偏移（TikZ `(+x, +y)`），不推进后续相对基准点 */
  Relative: 'retikz-keyword_relative',
  /** 累积相对偏移（TikZ `(++x, ++y)`），每段更新后续相对基准点 */
  Accumulate: 'retikz-keyword_accumulate',
} as const;

/** way 折角算子字面量类型 */
export type WayVia = typeof DrawWay.Hv | typeof DrawWay.Vh | typeof DrawWay.Hvh | typeof DrawWay.Vhv;

/** 可配置的三段折角 Way 算子 */
export type WayFoldOp = {
  /** 三段折角走向 */
  via: typeof DrawWay.Hvh | typeof DrawWay.Vhv;
  /** 中间腿的归一化位置 */
  fraction?: number;
};

/** way 闭合关键字字面量类型 */
export type WayCycle = typeof DrawWay.Cycle;

/**
 * 相对偏移对象项，与字符串简写 `'+dx,dy'` / `'++dx,dy'` 等价
 * @description 以前一段终点为基准（首项回退 `[0, 0]`）；`DrawWay.Relative` 只偏移当前目标，`DrawWay.Accumulate` 同时推进后续基准点。对象形式便于类型补全，解析时展开为 Core IR 的 `{ relative }` 或 `{ relativeAccumulate }`
 */
export type WayRelativeItem = {
  /** 以前一段终点为基准的水平与垂直偏移 */
  position: [number, number];
  /** 选择只偏移当前目标，或同时推进后续目标的累计基点 */
  type: typeof DrawWay.Relative | typeof DrawWay.Accumulate;
};

/**
 * 二次贝塞尔中缀算子，将前后两项之间的连接转为二次贝塞尔曲线
 * @template TControl 控制点类型，默认为 `IRControlPoint`
 */
export type WayCurveOp<TControl = IRControlPoint> = {
  /** 上一目标与下一目标之间的二次贝塞尔控制点 */
  curve: TControl;
};

/**
 * 三次贝塞尔中缀算子，将前后两项之间的连接转为三次贝塞尔曲线
 * @template TControl 控制点类型，默认为 `IRControlPoint`
 */
export type WayCubicOp<TControl = IRControlPoint> = {
  /** 从上一目标到下一目标依次使用的两个三次贝塞尔控制点 */
  cubic: [TControl, TControl];
};

/** 弯曲连接中缀算子，按给定方向和角度生成平滑弧线连接 */
export type WayBendOp = {
  /** 相对行进方向选择左弯或右弯 */
  bend: 'left' | 'right';
  /**
   * 弯曲角度（度）
   * @default 30
   */
  angle?: number;
};

/**
 * 圆弧算子，以上一项为圆心按起止角度与半径绘制弧段
 * @description 仅消费前一项作为圆心，不与下一项合并
 */
export type WayArcOp = {
  /** 以上一目标为圆心的圆弧参数 */
  arc: {
    /** 圆弧起始角，单位为度 */
    startAngle: number;
    /** 圆弧终止角，单位为度 */
    endAngle: number;
    /** 圆弧半径，支持统一或分轴半径 */
    radius: IRStepRadius;
  };
};

/** 整圆算子，以上一项为圆心按给定半径绘制闭合圆，绘制后当前位置仍停留在圆心 */
export type WayCircleOp = {
  /** 以上一目标为圆心绘制整圆的参数 */
  circle: {
    /** 整圆半径，使用绘图坐标单位 */
    radius: number;
  };
};

/** 整椭圆算子，以上一项为中心按水平与垂直半径绘制闭合椭圆，绘制后当前位置仍停留在中心 */
export type WayEllipseOp = {
  /** 以上一目标为中心绘制整椭圆的参数 */
  ellipse: {
    /** 椭圆沿水平轴与垂直轴的半径 */
    radius: IRStepAnisotropicRadius;
  };
};

/** 路径段标注输入：纯字符串等价于 `{ text }`，对象形式直接沿用 Core IR 步骤标注配置 */
export type WayLabel = IRStepLabel | string;

/**
 * 路径段标注前缀算子，为紧随其后的绘制段附加标注
 * @description 可作用于直线、折线、贝塞尔曲线、弯曲、圆弧、整圆和整椭圆；不能修饰 `DrawWay.Cycle`，连续使用或置于末尾未消费时会抛出异常
 */
export type WayLabelOp = {
  /** 应用于后续绘制段的标签文字或配置 */
  label: WayLabel;
};

/**
 * 单轴连接算子，将目标投影到当前局部坐标系的水平或垂直轴
 * @template TAxisTarget 单轴目标类型，默认为 `IRAxisLineTarget`
 */
export type WayAxisLineOp<TAxisTarget = IRAxisLineTarget> =
  | {
      /** 提供水平连接终点横坐标的目标 */
      horizontalTo: TAxisTarget | string;
    }
  | {
      /** 提供垂直连接终点纵坐标的目标 */
      verticalTo: TAxisTarget | string;
    };

/**
 * 路径 `way` 简写数组中的单个元素
 * @description 坐标、极坐标或节点引用字符串会展开为 `line`（首项为 `move`）；`WayRelativeItem` 展开为相对偏移；`horizontalTo`/`verticalTo` 展开为单轴直线；折线、贝塞尔与弯曲算子与下一项合并；圆弧、整圆、整椭圆算子以上一项为圆心；`DrawWay.Cycle` 闭合当前子路径
 * @template TTarget 目标点类型，默认为 `IRTarget`
 * @template TControl 贝塞尔控制点类型，默认为 `IRControlPoint`
 * @template TAxisTarget 单轴直线目标类型，默认为 `IRAxisLineTarget`
 */
export type WayItem<TTarget = IRTarget, TControl = IRControlPoint, TAxisTarget = IRAxisLineTarget> =
  | TTarget
  // 支持节点 ID、锚点、角度或相对偏移的字符串简写，由 parseTargetSugar 转为对象形式
  | string
  | WayRelativeItem
  | WayVia
  | WayFoldOp
  | WayCycle
  | WayCurveOp<TControl>
  | WayCubicOp<TControl>
  | WayBendOp
  | WayArcOp
  | WayCircleOp
  | WayEllipseOp
  | WayLabelOp
  | WayAxisLineOp<TAxisTarget>;

/**
 * 路径 `way` 简写数组，作为路径步骤序列的紧凑输入形态
 * @template TTarget 目标点类型，默认为 `IRTarget`
 * @template TControl 贝塞尔控制点类型，默认为 `IRControlPoint`
 * @template TAxisTarget 单轴直线目标类型，默认为 `IRAxisLineTarget`
 */
export type WayDSL<TTarget = IRTarget, TControl = IRControlPoint, TAxisTarget = IRAxisLineTarget> = Array<
  WayItem<TTarget, TControl, TAxisTarget>
>;

const normalizeLabel = (label: WayLabel): IRStepLabel => (typeof label === 'string' ? { text: label } : label);

/**
 * 统一路径语法的位置适配契约，适配器只做结构转换，不执行几何或数据求值
 * @template TTarget 目标点类型
 * @template TControl 贝塞尔控制点类型
 * @template TAxisTarget 单轴直线目标类型
 */
export type WayTargetAdapter<TTarget, TControl, TAxisTarget> = {
  /** 普通目标与目标简写 */
  target: (value: TTarget | string | WayRelativeItem) => TTarget;
  /** 贝塞尔绝对控制点 */
  control: (value: TControl) => TControl;
  /** 单轴步骤目标 */
  axisTarget: (value: TAxisTarget | string) => TAxisTarget;
};

/**
 * 保留领域位置类型的路径解析步骤，其余字段与 Core IR 步骤一致
 * @template TTarget 目标点类型
 * @template TControl 贝塞尔控制点类型
 * @template TAxisTarget 单轴直线目标类型
 */
export type WayParsedStep<TTarget, TControl, TAxisTarget> =
  | (Omit<IRMoveStep, 'to'> & { to: TTarget })
  | (Omit<IRLineStep, 'to'> & { to: TTarget })
  | (Omit<IRAxisLineStep, 'to'> & { to: TAxisTarget })
  | (Omit<Extract<IRFoldStep, { via: '-|' | '|-' }>, 'to'> & { to: TTarget })
  | (Omit<Extract<IRFoldStep, { via: '-|-' | '|-|' }>, 'to'> & { to: TTarget })
  | (Omit<IRCurveStep, 'to' | 'control'> & { to: TTarget; control: TControl })
  | (Omit<IRCubicStep, 'to' | 'control1' | 'control2'> & { to: TTarget; control1: TControl; control2: TControl })
  | (Omit<IRBendStep, 'to'> & { to: TTarget })
  | IRArcStep
  | IRCirclePathStep
  | IREllipsePathStep
  | Extract<IRStep, { kind: 'cycle' }>;

const WAY_OPERATOR_KEYS = [
  'horizontalTo',
  'verticalTo',
  'via',
  'label',
  'curve',
  'cubic',
  'bend',
  'arc',
  'circle',
  'ellipse',
] as const;

/**
 * 将 `way` 算子数组归约为保留领域位置类型的路径步骤序列
 * @description 领域目标对象不能使用保留算子字段；目标适配不改变算子顺序与标注消费规则
 * @template TTarget 目标点类型
 * @template TControl 贝塞尔控制点类型
 * @template TAxisTarget 单轴直线目标类型
 * @param way 路径 `way` 简写数组
 * @param adapter 将目标、控制点与单轴目标转换为领域类型的适配器
 * @returns 解析后的路径步骤序列
 * @throws {RetikzVanillaError} 算子顺序非法、缺少必要前后项、包含冲突算子或末尾存在未消费标注时抛出
 */
export const parseWayWithTargets = <TTarget, TControl, TAxisTarget>(
  way: WayDSL<TTarget, TControl, TAxisTarget>,
  adapter: WayTargetAdapter<TTarget, TControl, TAxisTarget>,
): Array<WayParsedStep<TTarget, TControl, TAxisTarget>> => {
  type Item = WayItem<TTarget, TControl, TAxisTarget>;
  const fail = (message: string): never => {
    throw new RetikzVanillaError(RetikzVanillaErrorCode.Normalize, `parseWay: ${message}`);
  };
  const operator = (item: Item): string | undefined => {
    if (item === DrawWay.Cycle) return 'cycle';
    if (item === DrawWay.Hv || item === DrawWay.Vh || item === DrawWay.Hvh || item === DrawWay.Vhv) return 'via';
    if (typeof item !== 'object' || item === null || Array.isArray(item)) return undefined;
    const names: Array<string> = [];
    for (const key of WAY_OPERATOR_KEYS) {
      if (key in item) names.push(key);
    }
    if ('position' in item && 'type' in item && names.length > 0) names.push('relative');
    if (names.length > 1) fail(`object contains multiple Way operators: ${names.join(', ')}`);
    return names[0];
  };
  const target = (item: Item): TTarget => adapter.target(item as TTarget | string | WayRelativeItem);
  if (way.length < 2) fail('way must contain at least 2 items');
  if (operator(way[0]) !== undefined) fail('way[0] must be a target (move start), got operator');
  const output: Array<WayParsedStep<TTarget, TControl, TAxisTarget>> = [
    { type: 'step', kind: 'move', to: target(way[0]) },
  ];
  let pendingLabel: IRStepLabel | undefined;
  for (let index = 1; index < way.length; index += 1) {
    const item = way[index];
    const operation = operator(item);
    if (operation === 'label') {
      if (pendingLabel !== undefined)
        fail(`label operator at index ${index} cannot directly follow another label operator`);
      pendingLabel = normalizeLabel((item as WayLabelOp).label);
      continue;
    }
    const label = pendingLabel === undefined ? {} : { label: pendingLabel };
    if (operation === 'cycle') {
      if (pendingLabel !== undefined) fail(`cycle step cannot carry a label (label operator at index ${index - 1})`);
      output.push({ type: 'step', kind: 'cycle' });
    } else if (operation === 'via' || operation === 'curve' || operation === 'cubic' || operation === 'bend') {
      const atEnd = index + 1 >= way.length;
      if (atEnd || operator(way[index + 1]) !== undefined) {
        const name =
          operation === 'via'
            ? `via operator '${typeof item === 'string' ? item : (item as WayFoldOp).via}'`
            : `${operation} operator`;
        fail(
          atEnd
            ? `${name} at end of way must be followed by a target`
            : `${name} must be followed by a target, got operator/keyword`,
        );
      }
      const to = target(way[++index]);
      if (operation === 'via') {
        if (typeof item === 'string') {
          output.push({ type: 'step', kind: 'fold', via: item as WayVia, to, ...label });
        } else {
          const { via, fraction } = item as WayFoldOp;
          output.push({
            type: 'step',
            kind: 'fold',
            via,
            to,
            ...(fraction === undefined ? {} : { fraction }),
            ...label,
          });
        }
      } else if (operation === 'curve') {
        output.push({
          type: 'step',
          kind: 'curve',
          to,
          control: adapter.control((item as WayCurveOp<TControl>).curve),
          ...label,
        });
      } else if (operation === 'cubic') {
        const controls = (item as WayCubicOp<TControl>).cubic;
        output.push({
          type: 'step',
          kind: 'cubic',
          to,
          control1: adapter.control(controls[0]),
          control2: adapter.control(controls[1]),
          ...label,
        });
      } else {
        const bend = item as WayBendOp;
        output.push({
          type: 'step',
          kind: 'bend',
          to,
          bendDirection: bend.bend,
          ...(bend.angle === undefined ? {} : { bendAngle: bend.angle }),
          ...label,
        });
      }
    } else if (operation === 'horizontalTo' || operation === 'verticalTo') {
      const axis = item as WayAxisLineOp<TAxisTarget>;
      output.push({
        type: 'step',
        kind: 'axis-line',
        axis: operation === 'horizontalTo' ? 'horizontal' : 'vertical',
        to: adapter.axisTarget('horizontalTo' in axis ? axis.horizontalTo : axis.verticalTo),
        ...label,
      });
    } else if (operation === 'arc') {
      output.push({ type: 'step', kind: 'arc', ...(item as WayArcOp).arc, ...label });
    } else if (operation === 'circle') {
      output.push({ type: 'step', kind: 'circlePath', ...(item as WayCircleOp).circle, ...label });
    } else if (operation === 'ellipse') {
      output.push({ type: 'step', kind: 'ellipsePath', ...(item as WayEllipseOp).ellipse, ...label });
    } else {
      output.push({ type: 'step', kind: 'line', to: target(item), ...label });
    }
    pendingLabel = undefined;
  }
  if (pendingLabel !== undefined) fail('label operator at end of way must be followed by a step');
  return output;
};

/**
 * 将 `way` 简写数组解析为标准 Core IR 路径步骤序列
 * @param way 路径 `way` 简写数组
 * @returns 解析后的 Core IR 步骤列表
 * @throws {RetikzVanillaError} 语法错误或目标字符串简写非法时抛出
 */
export const parseWay = (way: WayDSL): Array<IRStep> =>
  parseWayWithTargets(way, {
    target: value => {
      if (typeof value === 'object' && 'type' in value && 'position' in value) {
        return value.type === DrawWay.Accumulate
          ? { relativeAccumulate: value.position }
          : { relative: value.position };
      }
      return parseTargetSugar(value);
    },
    control: value => value,
    axisTarget: parseAxisLineTarget,
  });
