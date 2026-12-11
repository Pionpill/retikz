import type { ReactNode } from 'react';

import type { CollectedTypedChartDeclarations } from '../../_authoring';
import { collectTypedChartDeclarations } from '../../_authoring';
import type { LineEncodingsProps } from './LineEncodings';
import { LineEncodings } from './LineEncodings';
import type { LineChartMark, LineMarkProps } from './LineMark';
import { LineMark } from './LineMark';
import type { LinePropertiesProps } from './LineProperties';
import { LineProperties } from './LineProperties';

/** LineChart 直接子声明的收集结果 */
type CollectedLineChartDeclarations = CollectedTypedChartDeclarations<
  LineEncodingsProps,
  LinePropertiesProps,
  LineChartMark
>;

/**
 * 收集 `<LineChart>` 的公共子声明与折线图专属的 encodings、properties、mark 声明
 * @param children `<LineChart>` 的 JSX 子节点
 * @returns 收集到的折线图子声明集合
 */
export const collectLineChartDeclarations = (children: ReactNode): CollectedLineChartDeclarations =>
  collectTypedChartDeclarations(children, {
    encodingsComponent: LineEncodings,
    encodingsName: 'LineEncodings',
    propertiesComponent: LineProperties,
    propertiesName: 'LineProperties',
    markComponent: LineMark,
    createMark: (props: LineMarkProps): LineChartMark => ({
      ...props,
      kind: 'line',
    }),
  });
