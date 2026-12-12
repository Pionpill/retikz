import type { ReactNode } from 'react';

import type { CollectedTypedChartDeclarations } from '../../_authoring';
import { collectTypedChartDeclarations } from '../../_authoring';
import type { RegressionEncodingsProps } from './RegressionEncodings';
import { RegressionEncodings } from './RegressionEncodings';
import type { RegressionChartMark, RegressionMarkProps } from './RegressionMark';
import { RegressionMark } from './RegressionMark';
import type { RegressionPropertiesProps } from './RegressionProperties';
import { RegressionProperties } from './RegressionProperties';

/** RegressionChart direct-child declarations 的完整收集结果 */
type CollectedRegressionChartDeclarations = CollectedTypedChartDeclarations<
  RegressionEncodingsProps,
  RegressionPropertiesProps,
  RegressionChartMark
>;

/**
 * 收集 `<RegressionChart>` 的公共子声明与回归图专属的 encodings、properties、mark 声明
 * @param children `<RegressionChart>` 的 JSX 子节点
 * @returns 收集到的回归图子声明集合
 */
export const collectRegressionChartDeclarations = (children: ReactNode): CollectedRegressionChartDeclarations =>
  collectTypedChartDeclarations(children, {
    encodingsComponent: RegressionEncodings,
    encodingsName: 'RegressionEncodings',
    propertiesComponent: RegressionProperties,
    propertiesName: 'RegressionProperties',
    markComponent: RegressionMark,
    createMark: (props: RegressionMarkProps): RegressionChartMark => ({ ...props, kind: 'regression' }),
  });
