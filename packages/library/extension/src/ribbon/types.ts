import type { IRPolarPosition } from '@retikz/core';
import type { Vector2 } from '@retikz/math';
import type { infer as ZodInfer, input as ZodInput } from 'zod';

import type { RibbonPathSchema as CompleteRibbonPathSchema } from './path-schema';
import type {
  FixedRibbonWidthSchema,
  TaperRibbonWidthSchema,
  StopsRibbonWidthSchema,
  ProfileRibbonWidthSchema,
  RibbonArcCapSchema,
  RibbonCapSchema,
  RibbonEndpointSchema,
  RibbonPathOptionsSchema,
  RibbonLabelSchema,
  RibbonSamplingSchema,
  RibbonWidthSchema,
  RibbonWidthStopSchema,
} from './schema';

/** 端面轴线的作者输入：角度、非零向量或无命名 origin 的极坐标 */
type RibbonPolarDirection = Omit<IRPolarPosition, 'origin'> & { origin?: Vector2 | RibbonPolarDirection };
export type IRRibbonDirection = number | Vector2 | RibbonPolarDirection;

export type IRRibbonWidthStop = ZodInfer<typeof RibbonWidthStopSchema>;

export type IRFixedRibbonWidth = ZodInput<typeof FixedRibbonWidthSchema>;

export type IRTaperRibbonWidth = ZodInput<typeof TaperRibbonWidthSchema>;

export type IRStopsRibbonWidth = ZodInput<typeof StopsRibbonWidthSchema>;

export type IRProfileRibbonWidth = ZodInput<typeof ProfileRibbonWidthSchema>;

export type IRRibbonWidth = ZodInput<typeof RibbonWidthSchema>;

export type IRRibbonArcCap = ZodInput<typeof RibbonArcCapSchema>;

export type IRRibbonCap = ZodInput<typeof RibbonCapSchema>;

export type IRRibbonEndpoint = ZodInput<typeof RibbonEndpointSchema>;

export type IRRibbonSampling = ZodInput<typeof RibbonSamplingSchema>;

export type IRRibbonPathOptions = ZodInput<typeof RibbonPathOptionsSchema>;

export type IRRibbonLabel = ZodInput<typeof RibbonLabelSchema>;

/** Extension Ribbon 完整 Path subject */
export type IRRibbonPath = ZodInput<typeof CompleteRibbonPathSchema>;

/** 完整路径 schema 已物化的编译输入 */
export type CanonicalRibbonPath = ZodInfer<typeof CompleteRibbonPathSchema>;

/** 已物化端点默认值 */
export type CanonicalRibbonEndpoint = ZodInfer<typeof RibbonEndpointSchema>;

/** 已物化宽度默认值 */
export type CanonicalRibbonWidth = ZodInfer<typeof RibbonWidthSchema>;

/** 已物化采样默认值 */
export type CanonicalRibbonSampling = ZodInfer<typeof RibbonSamplingSchema>;

/** 按模式区分的编译消费形态 */
export type CanonicalRibbonOptions = ZodInfer<typeof RibbonPathOptionsSchema>;
