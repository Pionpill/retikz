import type { ReactInputEmbedContext } from '@retikz/react';
import type { InputMatrix } from '@retikz/standard-vanilla/collection';
import { matrixInputEmbedAdapter } from '@retikz/standard-vanilla/collection';
import type { IRMatrix } from '@retikz/standard/collection';
import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';
import type { CellProps } from '../cell';
import { collectCellMarkers, createCellsInput, markerCell } from '../cell';
import { MatrixCell } from './MatrixCell';
import { MatrixRow } from './MatrixRow';

/**
 * 二维网格矩阵容器 `Matrix` 的组件属性，用于配置行列间距、外侧行列索引、单元格默认样式及二维数据源
 * @description 内容来源在 `items`、`data`、`skeleton` 与由 `MatrixRow` 组成的 `children` 四者间互斥；四者全部省略时生成空矩阵，且 `dataExpand` 仅在使用 `data` 入口时生效。每行列数必须保持一致
 */
export type MatrixProps = Omit<IRMatrix, 'namespace' | 'type' | 'items' | 'data' | 'skeleton' | 'dataExpand'> &
  (
    | {
        /** 按行组织的显式二维单元格数组，与 `data`、`skeleton`、`children` 互斥；每格支持纯文本字符串或单元格配置对象 */
        items: Array<Array<string | CellProps>>;
        data?: never;
        skeleton?: never;
        children?: never;
        dataExpand?: never;
      }
    | {
        /** 用于自动展开矩阵单元格的二维 JSON 数据数组，与 `items`、`skeleton`、`children` 互斥 */
        data: NonNullable<IRMatrix['data']>;
        items?: never;
        skeleton?: never;
        children?: never;
        /**
         * 仅在使用 `data` 入口时生效的嵌套 JSON 数据展开策略，设为 `true` 时展开全部非空嵌套对象与数组，设为 `false` 时渲染为纯文本，也可传入数组仅展开指定类型
         * @default true
         */
        dataExpand?: IRMatrix['dataExpand'];
      }
    | {
        /** 不含真实数据的矩形示意骨架，支持按行列尺寸生成空白格或按二维文本生成符号格，与 `items`、`data`、`children` 互斥 */
        skeleton: NonNullable<IRMatrix['skeleton']>;
        items?: never;
        data?: never;
        children?: never;
        dataExpand?: never;
      }
    | {
        /** 由 `MatrixRow` 及其内部 `MatrixCell` 组成的 JSX 矩阵行列结构，与 `items`、`data`、`skeleton` 互斥 */
        children?: ReactNode;
        items?: never;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
  );

/**
 * 将 `Matrix` 组件属性转换为 Vanilla `InputMatrix` 输入，透传 `skeleton` 与 `data` 入口，或收集 `items` 与 `MatrixRow`、`MatrixCell` 子节点中的二维单元格内容
 * @description 通过 `items` 传入的纯字符串项在转换后保持字符串简写形式，其余单元格则会按行列顺序完成图形子节点转换并还原为二维数组
 * @param props 由 React 收集器提取的原始组件属性对象
 * @param context React 嵌入转换上下文
 * @returns 可交给 `matrixInputEmbedAdapter` 下沉的 `InputMatrix` 输入对象
 * @throws {RetikzStandardError} JSX 中存在非法行或单元格子节点，或某个单元格未生成恰好一个图形节点时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
const createMatrixInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { items, data, skeleton, children, dataExpand, ...input } = props as MatrixProps;
  if (skeleton !== undefined) return { ...input, skeleton } satisfies InputMatrix;
  if (data !== undefined)
    return { ...input, data, ...(dataExpand === undefined ? {} : { dataExpand }) } satisfies InputMatrix;

  const rows =
    items ??
    collectCellMarkers(children, MatrixRow, 'Matrix').map(row =>
      collectCellMarkers(row.children, MatrixCell, 'MatrixRow').map(markerCell),
    );
  const collected = createCellsInput(
    rows.flatMap(row => row.map(cell => (typeof cell === 'string' ? { content: cell } : cell))),
    context,
  );
  let cursor = 0;
  const result: InputMatrix = {
    ...input,
    items: rows.map(row =>
      row.map(cell => {
        const value = collected.cells[cursor++];
        return typeof cell === 'string' ? cell : value;
      }),
    ),
  };

  return result;
};

const MatrixComponent: FC<MatrixProps> = () => null;

/**
 * 绘制二维网格矩阵结构容器，支持通过 `items`、`data`、`skeleton` 属性或直属 `MatrixRow` 与 `MatrixCell` 子组件声明行列内容
 * @description 使用 JSX 子节点入口时，直属子节点仅接受 `MatrixRow`，每行内仅接受 `MatrixCell`（均允许通过 `Fragment` 分组），且每行列数须保持一致
 */
export const Matrix = MatrixComponent as StandardEmbeddableComponent<MatrixProps>;
Matrix.displayName = StandardDisplayName.Matrix;
Matrix.isTier2Embeddable = true;
Matrix.inputEmbedAdapter = matrixInputEmbedAdapter;
Matrix.createInputEmbedProps = createMatrixInput;
