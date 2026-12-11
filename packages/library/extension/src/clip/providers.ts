import type { ClipDefinition, CoreDependencyProvider } from '@retikz/core';
import { ProviderCapability } from '@retikz/core';

import {
  circleClipDefinition,
  compoundClipDefinition,
  ellipseClipDefinition,
  pathClipDefinition,
  polygonClipDefinition,
} from './definitions';

/**
 * 将裁剪区域定义包装为不可变的 Core 依赖提供者
 *
 * @param definition 待注册的裁剪区域定义
 * @returns 对应裁剪能力的依赖提供者
 */
const clipProviderOf = (definition: ClipDefinition): CoreDependencyProvider =>
  Object.freeze({
    key: Object.freeze({ capability: ProviderCapability.Clip, name: definition.kind }),
    makeDefinition: () => definition,
  });

/** 用于向 Core 注入圆形裁剪能力（`circle`）的依赖提供者 */
export const circleClipProvider = clipProviderOf(circleClipDefinition);

/** 用于向 Core 注入椭圆裁剪能力（`ellipse`）的依赖提供者 */
export const ellipseClipProvider = clipProviderOf(ellipseClipDefinition);

/** 用于向 Core 注入多边形裁剪能力（`polygon`）的依赖提供者 */
export const polygonClipProvider = clipProviderOf(polygonClipDefinition);

/** 用于向 Core 注入自定义路径裁剪能力（`path`）的依赖提供者 */
export const pathClipProvider = clipProviderOf(pathClipDefinition);

/** 用于向 Core 注入复合裁剪能力（`compound`）的依赖提供者 */
export const compoundClipProvider = clipProviderOf(compoundClipDefinition);
