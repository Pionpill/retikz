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

/**
 * 收集 `<RangedDotChart>` 的公共子声明与范围点图专属的 encodings、properties、mark 声明
 * @param children `<RangedDotChart>` 的 JSX 子节点
 * @returns 收集到的范围点图子声明集合
 */
export const collectRangedDotChartDeclarations = (children: ReactNode): CollectedRangedDotChartDeclarations =>
  collectTypedChartDeclarations(children, {
    encodingsComponent: RangedDotEncodings,
    encodingsName: 'RangedDotEncodings',
    propertiesComponent: RangedDotProperties,
    propertiesName: 'RangedDotProperties',
    markComponent: RangedDotMark,
    createMark: (props: RangedDotMarkProps): RangedDotChartMark => ({ ...props, kind: 'ranged-dot' }),
  });
