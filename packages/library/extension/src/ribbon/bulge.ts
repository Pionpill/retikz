import { NonNegativeNumberSchema } from '@retikz/foundation';
import { strictObject } from 'zod';

import { BuiltinRibbonWidthProfile } from './constants';
import { defineRibbonWidthProfile } from './profile-define';

/**
 * 内置的中部鼓起（`bulge`）流带宽度函数定义
 * @description 沿中心线按正弦半波（`sin(π * offset)`）从两端的 `base` 宽度平滑过渡到中点的 `peak` 宽度，适用于中间加宽或收缩的流带
 */
export const bulgeRibbonWidthProfileDefinition = defineRibbonWidthProfile({
  name: BuiltinRibbonWidthProfile.Bulge,
  paramsSchema: strictObject({ base: NonNegativeNumberSchema, peak: NonNegativeNumberSchema }),
  widthAt: ({ offset, params }) => {
    const t = Math.sin(Math.PI * offset);
    return params.base + (params.peak - params.base) * t;
  },
});

/** 内置的流带宽度函数定义集合，创建流带路径定义时默认注册 */
export const BUILTIN_RIBBON_WIDTH_PROFILES = [bulgeRibbonWidthProfileDefinition] as const;
