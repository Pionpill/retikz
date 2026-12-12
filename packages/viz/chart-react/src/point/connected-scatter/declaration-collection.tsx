import type { ReactNode } from 'react';

import type { CollectedTypedChartDeclarations } from '../../_authoring';
import { collectTypedChartDeclarations } from '../../_authoring';
import type { ConnectedScatterEncodingsProps } from './ConnectedScatterEncodings';
import { ConnectedScatterEncodings } from './ConnectedScatterEncodings';
import type { ConnectedScatterChartMark, ConnectedScatterMarkProps } from './ConnectedScatterMark';
import { ConnectedScatterMark } from './ConnectedScatterMark';
import type { ConnectedScatterPropertiesProps } from './ConnectedScatterProperties';
import { ConnectedScatterProperties } from './ConnectedScatterProperties';

/** ConnectedScatterChart 直接子声明的收集结果 */
type CollectedConnectedScatterChartDeclarations = CollectedTypedChartDeclarations<
  ConnectedScatterEncodingsProps,
  ConnectedScatterPropertiesProps,
  ConnectedScatterChartMark
>;

/**
 * 收集 `<ConnectedScatterChart>` 的公共子声明与连接散点图专属的 encodings、properties、mark 声明
 * @param children `<ConnectedScatterChart>` 的 JSX 子节点
 * @returns 收集到的连接散点图子声明集合
 */
export const collectConnectedScatterChartDeclarations = (
  children: ReactNode,
): CollectedConnectedScatterChartDeclarations =>
  collectTypedChartDeclarations(children, {
    encodingsComponent: ConnectedScatterEncodings,
    encodingsName: 'ConnectedScatterEncodings',
    propertiesComponent: ConnectedScatterProperties,
    propertiesName: 'ConnectedScatterProperties',
    markComponent: ConnectedScatterMark,
    createMark: (props: ConnectedScatterMarkProps): ConnectedScatterChartMark => ({
      ...props,
      kind: 'connected-scatter',
    }),
  });
