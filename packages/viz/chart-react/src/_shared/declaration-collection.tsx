import type { LayoutProps } from '@retikz/react';
import type { ReactElement, ReactNode } from 'react';
import { createElement, Fragment, isValidElement } from 'react';

import { RetikzChartReactError } from '../error';
import type { ChartCoordinateProps } from './ChartCoordinate';
import { ChartCoordinate } from './ChartCoordinate';
import type { ChartDataProps } from './ChartData';
import { ChartData } from './ChartData';
import type { ChartExtensionProps } from './ChartExtension';
import { ChartExtension } from './ChartExtension';
import type { ChartLayoutProps } from './ChartLayout';
import { ChartLayout } from './ChartLayout';

/** Chart declaration 在原始 children 中的稳定 slot 路径 */
export type ChartDeclarationPath = ReadonlyArray<string | number>;

/**
 * 携带原始 slot 路径的 Chart declaration
 * @template TProps 具体图表 React 组件或声明组件接受的属性类型
 */
export type CollectedChartDeclaration<TProps> = Readonly<{
  /** 当前声明组件的原始属性 */
  props: TProps;
  /** 用于定位重复或非法声明的 JSX 来源路径 */
  path: ChartDeclarationPath;
}>;

/** Chart 公共 declaration 收集结果 */
export type CollectedChartDeclarations = Readonly<{
  /** 唯一数据声明及其来源路径 */
  data?: CollectedChartDeclaration<ChartDataProps>;
  /** 唯一坐标系声明及其来源路径 */
  coordinate?: CollectedChartDeclaration<ChartCoordinateProps>;
  /** 唯一布局声明及其来源路径 */
  layout?: CollectedChartDeclaration<ChartLayoutProps>;
  /** 唯一 Plot 扩展声明及其来源路径 */
  extension?: CollectedChartDeclaration<ChartExtensionProps>;
}>;

/** 具体 chartType declaration 的 direct-child 收集回调 */
type ChartTypeDeclarationCollector = (element: ReactElement, path: ChartDeclarationPath) => boolean;

const duplicateDeclarationError = (name: string, path: ChartDeclarationPath): RetikzChartReactError =>
  new RetikzChartReactError(`chart react: ${name} may appear at most once at ${JSON.stringify(path)}`);

/**
 * 收集图表公共子声明（`ChartData`、`ChartCoordinate`、`ChartLayout`、`ChartExtension`），并将具体类型子声明交由回调处理
 * @param children 去除展示文本标记后的 JSX 子节点
 * @param collectChartTypeDeclaration 具体图表类型提供的子声明识别回调
 * @returns 收集到的公共子声明对象
 * @throws {RetikzChartReactError} 当公共声明重复出现或遇到未支持的直接子节点时抛出
 */
export const collectChartDeclarations = (
  children: ReactNode,
  collectChartTypeDeclaration: ChartTypeDeclarationCollector,
): CollectedChartDeclarations => {
  let data: CollectedChartDeclaration<ChartDataProps> | undefined;
  let coordinate: CollectedChartDeclaration<ChartCoordinateProps> | undefined;
  let layout: CollectedChartDeclaration<ChartLayoutProps> | undefined;
  let extension: CollectedChartDeclaration<ChartExtensionProps> | undefined;

  const visit = (value: ReactNode, path: ChartDeclarationPath): void => {
    if (Array.isArray(value)) {
      value.forEach((child, index) => visit(child, [...path, index]));
      return;
    }

    if (value === null || value === undefined || typeof value === 'boolean') return;
    if (!isValidElement(value)) {
      throw new RetikzChartReactError(
        `chart react: unsupported direct Chart child at ${JSON.stringify(path)}; place Plot declarations inside <ChartExtension>`,
      );
    }

    if (value.type === Fragment) {
      visit(value.props.children as ReactNode, [...path, 'children']);
      return;
    }

    if (value.type === ChartData) {
      if (data !== undefined) throw duplicateDeclarationError('ChartData', path);
      data = { props: value.props as ChartDataProps, path };
      return;
    }

    if (value.type === ChartCoordinate) {
      if (coordinate !== undefined) throw duplicateDeclarationError('ChartCoordinate', path);
      coordinate = { props: value.props as ChartCoordinateProps, path };
      return;
    }

    if (value.type === ChartLayout) {
      if (layout !== undefined) throw duplicateDeclarationError('ChartLayout', path);
      layout = { props: value.props as ChartLayoutProps, path };
      return;
    }

    if (value.type === ChartExtension) {
      if (extension !== undefined) throw duplicateDeclarationError('ChartExtension', path);
      extension = { props: value.props as ChartExtensionProps, path };
      return;
    }

    if (collectChartTypeDeclaration(value, path)) return;

    throw new RetikzChartReactError(
      `chart react: unsupported direct Chart child at ${JSON.stringify(path)}; place Plot declarations inside <ChartExtension>`,
    );
  };

  visit(children, ['children']);

  return {
    ...(data === undefined ? {} : { data }),
    ...(coordinate === undefined ? {} : { coordinate }),
    ...(layout === undefined ? {} : { layout }),
    ...(extension === undefined ? {} : { extension }),
  };
};

const assertPositiveFiniteDimension = (name: 'width' | 'height', value: number | undefined): void => {
  if (value === undefined) return;
  if (!Number.isFinite(value) || value <= 0) {
    throw new RetikzChartReactError(`chart react: ChartLayout ${name} must be a positive finite number`);
  }
};

const sourceLayoutOf = (props: ChartLayoutProps): ChartLayoutProps['layout'] => {
  if (props.layout !== undefined) return props.layout;

  const mirrored = {
    ...(props.width === undefined ? {} : { width: props.width }),
    ...(props.height === undefined ? {} : { height: props.height }),
  };

  return Object.keys(mirrored).length === 0 ? undefined : mirrored;
};

/** standalone Chart 交给 Layout host 的尺寸与已移除 host dimensions 的 children */
type StandaloneChartDeclarations = Readonly<{
  /** 交给独立图表内容收集器的 JSX 声明 */
  children: ReactNode;
  /** 独立 Layout 宿主采用的宽、高与取景范围 */
  host: Pick<LayoutProps, 'width' | 'height' | 'viewBox'>;
}>;

/**
 * 为独立渲染的图表提取外层 `<Layout>` 宿主尺寸与 `viewBox`，并将 `<ChartLayout>` 规范化为仅含 `layout` 的内部子声明
 * @param children 图表组件的原始 JSX 子节点
 * @param rootLayout 可选的根级 `layout` 属性，优先级高于 `<ChartLayout>` 宿主宽高
 * @returns 包含改写后 `children` 与外层 `<Layout>` 宿主属性的对象
 * @throws {RetikzChartReactError} 当 `<ChartLayout>` 重复出现或宽高不是正有限数值时抛出
 */
export const prepareStandaloneChartDeclarations = (
  children: ReactNode,
  rootLayout?: ChartLayoutProps['layout'],
): StandaloneChartDeclarations => {
  let layoutCount = 0;

  const visit = (value: ReactNode): ReactNode => {
    if (Array.isArray(value)) return value.map(visit);
    if (!isValidElement(value)) return value;
    if (value.type === Fragment)
      return createElement(Fragment, { key: value.key }, visit(value.props.children as ReactNode));
    if (value.type !== ChartLayout) return value;

    layoutCount += 1;
    if (layoutCount > 1) throw duplicateDeclarationError('ChartLayout', ['children']);

    const props = value.props as ChartLayoutProps;
    assertPositiveFiniteDimension('width', props.width);
    assertPositiveFiniteDimension('height', props.height);
    const layout = sourceLayoutOf(props);

    return layout === undefined ? null : createElement(ChartLayout, { key: value.key, layout });
  };

  const preparedChildren = visit(children);

  let childHost: Pick<ChartLayoutProps, 'width' | 'height'> = {};
  let childLayout: ChartLayoutProps['layout'];

  const readHost = (value: ReactNode): void => {
    if (Array.isArray(value)) {
      value.forEach(readHost);
      return;
    }

    if (!isValidElement(value)) return;
    if (value.type === Fragment) {
      readHost(value.props.children as ReactNode);
      return;
    }

    if (value.type !== ChartLayout) return;

    const props = value.props as ChartLayoutProps;
    childLayout = sourceLayoutOf(props);
    childHost = {
      ...(props.width === undefined ? {} : { width: props.width }),
      ...(props.height === undefined ? {} : { height: props.height }),
    };
  };

  readHost(children);
  assertPositiveFiniteDimension('width', rootLayout?.width);
  assertPositiveFiniteDimension('height', rootLayout?.height);
  const host =
    rootLayout === undefined
      ? childHost
      : {
          ...(rootLayout.width === undefined ? {} : { width: rootLayout.width }),
          ...(rootLayout.height === undefined ? {} : { height: rootLayout.height }),
        };
  const layout = rootLayout ?? childLayout;

  return {
    children: preparedChildren,
    host: {
      ...host,
      ...(layout?.width !== undefined && layout.height !== undefined
        ? { viewBox: { x: 0, y: 0, width: layout.width, height: layout.height } }
        : {}),
    },
  };
};

const isOrdinaryIterable = (value: unknown): value is Iterable<unknown> =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  !isValidElement(value) &&
  Symbol.iterator in value;

/**
 * 校验 `<ChartExtension>` 子节点不包含普通 `Iterable` 容器（仅支持 Plot 声明、数组、`Fragment` 与空槽位）
 * @param children `<ChartExtension>` 的 JSX 子节点
 * @throws {RetikzChartReactError} 当子节点包含非数组的普通 `Iterable` 对象时抛出
 */
export const assertChartExtensionChildren = (children: ReactNode): void => {
  const visit = (value: ReactNode): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    if (isOrdinaryIterable(value)) {
      throw new RetikzChartReactError(
        'chart react: ChartExtension children support Plot declarations, arrays, Fragment, and empty slots',
      );
    }

    if (isValidElement(value) && value.type === Fragment) visit(value.props.children as ReactNode);
  };

  visit(children);
};
