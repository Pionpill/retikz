import type { IRTextBlock } from '@retikz/core';
import type { FC, ReactNode } from 'react';

import type { ChartDeclarationPath, CollectedChartDeclaration, CollectedChartDeclarations } from '../_shared';
import { collectChartDeclarations, splitPresentationMarkers } from '../_shared';
import { RetikzChartReactError } from '../error';

/**
 * 具体 Chart chartType direct-child declarations 的共享收集结果
 * @template TEncodings 当前图表的精确字段映射结构类型
 * @template TProperties 当前图表的精确视觉属性结构类型
 * @template TMark 由 mark 子声明转换得到的领域输入类型
 */
export type CollectedTypedChartDeclarations<TEncodings, TProperties, TMark> = CollectedChartDeclarations &
  Readonly<{
    /** 带来源路径的唯一字段映射声明 */
    encodings?: CollectedChartDeclaration<TEncodings>;
    /** 带来源路径的唯一常量属性声明 */
    properties?: CollectedChartDeclaration<TProperties>;
    /** 按作者顺序收集的 mark 输入 */
    marks?: Array<TMark>;
    /** 按固定语义槽位收集的标题、副标题、注释与来源文本 */
    presentation: Partial<Record<'title' | 'subtitle' | 'note' | 'source', IRTextBlock>>;
  }>;

type ChartDeclarationCollectionOptions<TEncodings, TProperties, TMarkProps, TMark> = Readonly<{
  encodingsComponent: FC<TEncodings>;
  encodingsName: string;
  propertiesComponent: FC<TProperties>;
  propertiesName: string;
  markComponent: FC<TMarkProps>;
  createMark: (props: TMarkProps) => TMark;
}>;

const duplicateDeclarationError = (name: string, path: ChartDeclarationPath): RetikzChartReactError =>
  new RetikzChartReactError(`chart react: ${name} may appear at most once at ${JSON.stringify(path)}`);

/**
 * 收集具体图表组件下的公共子声明、展示文本标记与图表专属的 encodings / properties / mark 子声明
 * @template TEncodings 当前图表的精确字段映射结构类型
 * @template TProperties 当前图表的精确视觉属性结构类型
 * @template TMarkProps 图元子声明组件接受的属性类型
 * @template TMark 由图元子声明转换得到的领域图元 IR 类型
 * @param children 图表组件的 JSX 子节点
 * @param options 当前图表对应的 encodings、properties 与 mark 声明组件及转换配置
 * @returns 汇总后的公共与图表专属子声明集合
 * @throws {RetikzChartReactError} 当唯一声明重复出现或包含未识别子元素时抛出
 */
export const collectTypedChartDeclarations = <TEncodings, TProperties, TMarkProps, TMark>(
  children: ReactNode,
  options: ChartDeclarationCollectionOptions<TEncodings, TProperties, TMarkProps, TMark>,
): CollectedTypedChartDeclarations<TEncodings, TProperties, TMark> => {
  const presentationSplit = splitPresentationMarkers(children);
  let encodings: CollectedChartDeclaration<TEncodings> | undefined;
  let properties: CollectedChartDeclaration<TProperties> | undefined;
  const marks: Array<TMark> = [];
  const common = collectChartDeclarations(presentationSplit.chartChildren, (element, path) => {
    if (element.type === options.encodingsComponent) {
      if (encodings !== undefined) throw duplicateDeclarationError(options.encodingsName, path);
      encodings = { props: element.props as TEncodings, path };
      return true;
    }

    if (element.type === options.propertiesComponent) {
      if (properties !== undefined) throw duplicateDeclarationError(options.propertiesName, path);
      properties = { props: element.props as TProperties, path };
      return true;
    }

    if (element.type === options.markComponent) {
      marks.push(options.createMark(element.props as TMarkProps));
      return true;
    }

    return false;
  });

  return {
    ...common,
    ...(encodings === undefined ? {} : { encodings }),
    ...(properties === undefined ? {} : { properties }),
    ...(marks.length === 0 ? {} : { marks }),
    presentation: presentationSplit.presentation,
  };
};
