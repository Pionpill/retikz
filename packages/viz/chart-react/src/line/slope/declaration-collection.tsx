import type { ReactNode } from 'react';

import type { CollectedTypedChartDeclarations } from '../../_authoring';
import { collectTypedChartDeclarations } from '../../_authoring';
import type { SlopeEncodingsProps } from './SlopeEncodings';
import { SlopeEncodings } from './SlopeEncodings';
import type { SlopeChartMark, SlopeMarkProps } from './SlopeMark';
import { SlopeMark } from './SlopeMark';
import type { SlopePropertiesProps } from './SlopeProperties';
import { SlopeProperties } from './SlopeProperties';

/** SlopeChart 直接子声明的收集结果 */
type CollectedSlopeChartDeclarations = CollectedTypedChartDeclarations<
  SlopeEncodingsProps,
  SlopePropertiesProps,
  SlopeChartMark
>;

/**
 * 收集 `<SlopeChart>` 的公共子声明与坡度图专属的 encodings、properties、mark 声明
 * @param children `<SlopeChart>` 的 JSX 子节点
 * @returns 收集到的坡度图子声明集合
 */
export const collectSlopeChartDeclarations = (children: ReactNode): CollectedSlopeChartDeclarations =>
  collectTypedChartDeclarations(children, {
    encodingsComponent: SlopeEncodings,
    encodingsName: 'SlopeEncodings',
    propertiesComponent: SlopeProperties,
    propertiesName: 'SlopeProperties',
    markComponent: SlopeMark,
    createMark: (props: SlopeMarkProps): SlopeChartMark => ({
      ...props,
      kind: 'slope',
    }),
  });
