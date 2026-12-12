import type { ReactNode } from 'react';

import type { CollectedTypedChartDeclarations } from '../../_authoring';
import { collectTypedChartDeclarations } from '../../_authoring';
import type { StripEncodingsProps } from './StripEncodings';
import { StripEncodings } from './StripEncodings';
import type { StripChartMark, StripMarkProps } from './StripMark';
import { StripMark } from './StripMark';
import type { StripPropertiesProps } from './StripProperties';
import { StripProperties } from './StripProperties';

/** StripChart direct-child declarations 的完整收集结果 */
type CollectedStripChartDeclarations = CollectedTypedChartDeclarations<
  StripEncodingsProps,
  StripPropertiesProps,
  StripChartMark
>;

/**
 * 收集 `<StripChart>` 的公共子声明与条带图专属的 encodings、properties、mark 声明
 * @param children `<StripChart>` 的 JSX 子节点
 * @returns 收集到的条带图子声明集合
 */
export const collectStripChartDeclarations = (children: ReactNode): CollectedStripChartDeclarations => {
  return collectTypedChartDeclarations(children, {
    encodingsComponent: StripEncodings,
    encodingsName: 'StripEncodings',
    propertiesComponent: StripProperties,
    propertiesName: 'StripProperties',
    markComponent: StripMark,
    createMark: (props: StripMarkProps): StripChartMark => ({ ...props, kind: 'strip' }),
  });
};
