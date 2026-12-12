import type { IRTarget } from '@retikz/core';
import { parseTargetSugar } from '@retikz/vanilla';
import type { InputPath, InputTarget } from '@retikz/vanilla';
import { normalizePathArrow } from '@retikz/vanilla';

/** 支持 Vanilla 路径简写语法的形状属性子集，目前包含 `arrow` 箭头配置 */
type InputShapeProperties = Pick<InputPath, 'arrow'>;

/**
 * 将持久化形状 IR 类型映射为对应的 Vanilla 输入类型
 * @description 分布式保留原联合类型的全部几何分支，省略固定的 `type` 与 `namespace` 标识字段，替换 `arrow` 以支持路径箭头简写；对于 `center`、`corner1` 与 `corner2` 字段，仅当原分支完整接受 `IRTarget` 时开放 `InputTarget` 简写，其余分支保留原有的字面坐标约束
 * @template TSource 持久化形状的 IR 类型，决定保留的几何分支及允许使用目标简写的定位字段
 */
export type InputShape<TSource> = TSource extends object
  ? {
      [
        TKey in keyof TSource as TKey extends 'type' | 'namespace' | keyof InputShapeProperties ? never : TKey
      ]: TKey extends 'center' | 'corner1' | 'corner2'
        ? IRTarget extends TSource[TKey]
          ? InputTarget
          : TSource[TKey]
        : TSource[TKey];
    } & InputShapeProperties
  : never;

/** 移除 `namespace` 与 `type` 固定标识字段后的持久化形状属性类型 */
type ShapeProperties<TSource> = TSource extends object ? Omit<TSource, 'namespace' | 'type'> : never;

/**
 * 将 Vanilla 形状输入中的目标坐标与箭头简写归一化为可构造标准形状 IR 的属性对象
 * @description 通过 `normalizePathArrow` 展开 `arrow` 简写，通过 `parseTargetSugar` 解析 `center`、`corner1` 与 `corner2` 中的目标简写，并剔除值为 `undefined` 的字段
 * @template TSource 目标形状的 IR 类型，返回值对应其省略 `namespace` 与 `type` 后的属性结构
 * @param input 包含几何、样式、可选 `id` 及 Vanilla 简写的形状输入对象
 * @returns 已展开简写且可直接传入对应 `create*` 形状构造函数的属性对象
 */
export const normalizeShapeInput = <TSource>(
  input: InputShape<TSource> & { id?: string },
): ShapeProperties<TSource> => {
  const properties = { ...input, arrow: normalizePathArrow(input.arrow) };
  return Object.fromEntries(
    Object.entries(properties)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [
        key,
        key === 'center' || key === 'corner1' || key === 'corner2' ? parseTargetSugar(value as InputTarget) : value,
      ]),
  ) as ShapeProperties<TSource>;
};
