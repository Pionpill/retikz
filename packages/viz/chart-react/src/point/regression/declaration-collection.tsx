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

/** 收集 RegressionChart 的公共与具体类型 direct-child declarations */
export const collectRegressionChartDeclarations = (children: ReactNode): CollectedRegressionChartDeclarations =>
  collectTypedChartDeclarations(children, {
    encodingsComponent: RegressionEncodings,
    encodingsName: 'RegressionEncodings',
    propertiesComponent: RegressionProperties,
    propertiesName: 'RegressionProperties',
    markComponent: RegressionMark,
    createMark: (props: RegressionMarkProps): RegressionChartMark => ({ ...props, kind: 'regression' }),
  });
