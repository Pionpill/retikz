import type { ReactInputEmbedContext } from '@retikz/react';
import { convertReactToInputScene } from '@retikz/react';
import type { InputCell } from '@retikz/standard-vanilla/collection';
import type { IRCell, IRArrayCell } from '@retikz/standard/collection';
import { RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/collection';
import type { FC, ReactElement, ReactNode } from 'react';
import { Children, Fragment, isValidElement } from 'react';

type CellLayoutSource = IRArrayCell['layout'];

type CellWithLayout<TLayout extends CellLayoutSource> = Omit<IRCell, 'layout'> & { layout?: TLayout };

/**
 * 集合属性入口（如 `items`、`entries`）使用的单个单元格配置，接受纯文本内容以及单元格级样式与布局覆盖
 * @description 需要在单元格内嵌入图形或嵌套组件时，改用对应集合的单元格标记组件并通过 `children` 传入
 * @template TLayout 单元格允许的布局覆盖类型，默认沿用 `IRCell['layout']`
 */
export type CellProps<TLayout extends CellLayoutSource = IRCell['layout']> = Omit<
  CellWithLayout<TLayout>,
  'content'
> & {
  /** 单元格内显示的纯文本内容，省略时生成空单元格 */
  content?: string;
};

/**
 * 集合单元格标记组件共用的属性类型，支持通过 `text` 传入纯文本或通过 `children` 传入单个可绘制图形
 * @description `text` 与 `children` 互斥；两者同时省略时生成空单元格
 * @template TLayout 单元格允许的布局覆盖类型，默认沿用 `IRCell['layout']`
 */
export type CellMarkerProps<TLayout extends CellLayoutSource = IRCell['layout']> = Omit<
  CellWithLayout<TLayout>,
  'content'
> &
  (
    | {
        /** 单元格内显示的纯文本内容，与 `children` 互斥 */
        text?: string;
        children?: never;
      }
    | {
        text?: never;
        /** 恰好产生一个可绘制图形的 JSX 子节点，与 `text` 互斥 */
        children: ReactNode;
      }
  );

/**
 * 从属性入口或 JSX 标记组件收集得到的中间单元格对象，保留待转换的纯文本或单个绘制子节点
 * @template TLayout 收集前后保持一致的单元格布局覆盖类型，默认沿用 `IRCell['layout']`
 */
export type DrawableCell<TLayout extends CellLayoutSource = IRCell['layout']> = Omit<
  CellWithLayout<TLayout>,
  'content'
> & {
  /** 待转换的纯文本或单个可绘制 JSX 子节点，省略时表示空单元格 */
  content?: ReactNode;
};

/**
 * 抛出集合单元格作者态非法错误，用于拦截脱离直属容器的标记组件或不合法的 JSX 结构
 * @param message 描述具体违规原因的错误说明
 * @throws {RetikzStandardError} 始终抛出错误码为 `RetikzStandardErrorCode.AuthoringInvalid` 的异常
 */
export const invalidCellAuthoring = (message: string): never => {
  throw new RetikzStandardError({
    code: RetikzStandardErrorCode.AuthoringInvalid,
    message,
    details: { operation: 'collectCells' },
  });
};

/**
 * 递归展开子节点中的数组与 `Fragment`，忽略 `null`、`undefined` 和布尔占位节点，并收集符合要求的直属子项标记组件属性
 * @template T 目标标记组件接受的属性类型
 * @param children 容器组件收到的 JSX 子节点
 * @param marker 允许作为直属子项的标记组件构造函数
 * @param label 当前容器组件的名称，用于拼装错误提示信息
 * @returns 按声明顺序提取的标记组件属性列表
 * @throws {RetikzStandardError} 遇到非 `Fragment` 且不属于 `marker` 的子节点时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const collectCellMarkers = <T extends object>(children: ReactNode, marker: FC<T>, label: string): Array<T> => {
  const result: Array<T> = [];
  Children.forEach(children, child => {
    if (child === null || child === undefined || typeof child === 'boolean') return;
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      result.push(...collectCellMarkers(child.props.children, marker, label));
    } else if (isValidElement(child) && child.type === marker) {
      result.push((child as ReactElement<T>).props);
    } else {
      invalidCellAuthoring(`${label} accepts only its direct marker children.`);
    }
  });

  return result;
};

/**
 * 将单元格标记组件的 `text` 或 `children` 统一映射到 `content` 字段，并保留其余单元格样式与布局覆盖
 * @template TLayout 单元格允许的布局覆盖类型
 * @param props 单元格标记组件的属性对象
 * @returns 可交给 `createCellsInput` 进一步转换的中间单元格对象
 */
export const markerCell = <TLayout extends CellLayoutSource>(
  props: CellMarkerProps<TLayout>,
): DrawableCell<TLayout> => {
  const { text, children, ...cell } = props;
  return { ...cell, content: text ?? children };
};

/**
 * 将中间单元格列表转换为 Vanilla 适配层所需的 `InputCell` 列表
 * @description 空单元格会移除 `content` 字段，纯文本直接透传，JSX 子节点则通过 `convertReactToInputScene` 编译并校验其恰好生成一个图形输入节点
 * @template TLayout 内容转换前后保留的单元格布局覆盖类型
 * @param cells 待转换的中间单元格列表
 * @param context React 嵌入转换上下文，用于生成稳定的嵌套嵌入前缀标识
 * @returns 包含转换后 `cells` 数组的结果对象
 * @throws {RetikzStandardError} 单元格的 JSX 子节点未生成恰好一个图形节点时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const createCellsInput = <TLayout extends CellLayoutSource>(
  cells: Array<DrawableCell<TLayout>>,
  context: ReactInputEmbedContext,
) => {
  const inputs: Array<InputCell<CellWithLayout<TLayout>>> = cells.map((cell, index) => {
    if (cell.content === undefined) {
      const { content, ...empty } = cell;
      void content;
      return empty;
    }

    if (typeof cell.content === 'string') return { ...cell, content: cell.content };

    const collected = convertReactToInputScene(cell.content, { embedIdPrefix: `${context.id}:cell:${index}` });
    const children = collected.children;
    if (children.length !== 1) {
      return invalidCellAuthoring('Each collection cell requires exactly one authoring child.');
    }

    return { ...cell, content: children[0] };
  });

  return { cells: inputs };
};

/**
 * 收集一维集合（如 `Array`、`Queue`、`Stack`）的单元格输入，优先读取 `items` 属性，未提供时从直属标记组件 `children` 收集
 * @description 通过 `items` 传入的纯字符串项在转换后仍保持字符串简写形式，其余单元格对象则会完成图形子节点收集
 * @template TLayout 单元格允许的布局覆盖类型
 * @param items 通过属性传入的字符串或单元格对象列表
 * @param children 通过 JSX 传入的子节点，仅在 `items` 为 `undefined` 时解析
 * @param marker 当前集合允许的直属单元格标记组件
 * @param label 当前集合组件的名称，用于拼装错误提示信息
 * @param context React 嵌入转换上下文
 * @returns 包含转换后一维单元格列表 `cells` 的结果对象
 * @throws {RetikzStandardError} JSX 中存在非法直属子节点，或某个单元格未生成恰好一个图形节点时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const createLinearCellsInput = <TLayout extends CellLayoutSource>(
  items: Array<string | CellProps<TLayout>> | undefined,
  children: ReactNode,
  marker: FC<CellMarkerProps<TLayout>>,
  label: string,
  context: ReactInputEmbedContext,
) => {
  const cells = items ?? collectCellMarkers(children, marker, label).map(markerCell<TLayout>);
  const collected = createCellsInput<TLayout>(
    cells.map(cell => (typeof cell === 'string' ? { content: cell } : cell)),
    context,
  );
  return {
    cells: collected.cells.map((cell, index) => (typeof cells[index] === 'string' ? cells[index] : cell)),
  };
};
