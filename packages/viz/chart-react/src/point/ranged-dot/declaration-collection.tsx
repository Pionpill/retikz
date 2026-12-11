import type { ReactNode } from 'react';

import type { CollectedTypedChartDeclarations } from '../../_authoring';
import { collectTypedChartDeclarations } from '../../_authoring';
import type { RangedDotEncodingsProps } from './RangedDotEncodings';
import { RangedDotEncodings } from './RangedDotEncodings';
import type { RangedDotChartMark, RangedDotMarkProps } from './RangedDotMark';
import { RangedDotMark } from './RangedDotMark';
import type { RangedDotPropertiesProps } from './RangedDotProperties';
import { RangedDotProperties } from './RangedDotProperties';

/** RangedDotChart 直接子声明的收集结果 */
type CollectedRangedDotChartDeclarations = CollectedTypedChartDeclarations<
  RangedDotEncodingsProps,
  RangedDotPropertiesProps,
  RangedDotChartMark
>;

/** 收集 RangedDotChart 的 encodings、properties 与 mark 声明 */
export const collectRangedDotChartDeclarations = (children: ReactNode): CollectedRangedDotChartDeclarations =>
  collectTypedChartDeclarations(children, {
    encodingsComponent: RangedDotEncodings,
    encodingsName: 'RangedDotEncodings',
    propertiesComponent: RangedDotProperties,
    propertiesName: 'RangedDotProperties',
    markComponent: RangedDotMark,
    createMark: (props: RangedDotMarkProps): RangedDotChartMark => ({ ...props, kind: 'ranged-dot' }),
  });
