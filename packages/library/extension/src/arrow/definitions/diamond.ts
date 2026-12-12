import type { CoreDependencyProvider } from '@retikz/core';
import { defineArrow } from '@retikz/core';

import { BuiltinExtensionArrowName } from '../constants';
import { buildFilledPath, buildHollowPath } from './marker-path';

/**
 * 实心菱形箭头定义（`diamond`）
 * @description 绘制前后对称的闭合实心菱形端点，连线衔接到尾部顶点，默认长度为 `11`、默认宽度为 `6`
 */
export const diamondArrowDefinition = defineArrow({
  name: BuiltinExtensionArrowName.Diamond,
  backX: 0,
  lineContactX: 0,
  defaultLength: 11,
  defaultWidth: 6,
  emit: context => [
    buildFilledPath(context, [
      [0, 5],
      [5, 0],
      [10, 5],
      [5, 10],
    ]),
  ],
});

/** 实心菱形箭头（`diamond`）的静态 Core 依赖提供者，用于向 Core 注册 `diamondArrowDefinition` */
export const diamondArrowProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'arrow', name: diamondArrowDefinition.name }),
  makeDefinition: () => diamondArrowDefinition,
});

/**
 * 空心菱形箭头定义（`openDiamond`）
 * @description 绘制前后对称的闭合空心菱形端点，默认使用圆角拐点描边，连线衔接到尾部顶点，默认长度为 `11`、默认宽度为 `6`
 */
export const openDiamondArrowDefinition = defineArrow({
  name: BuiltinExtensionArrowName.OpenDiamond,
  hollow: true,
  backX: 1,
  lineContactX: 1,
  tipX: 9,
  defaultLength: 11,
  defaultWidth: 6,
  emit: context => [
    buildHollowPath(
      context,
      [
        [1, 5],
        [5, 1],
        [9, 5],
        [5, 9],
      ],
      { lineJoin: 'round' },
    ),
  ],
});

/** 空心菱形箭头（`openDiamond`）的静态 Core 依赖提供者，用于向 Core 注册 `openDiamondArrowDefinition` */
export const openDiamondArrowProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'arrow', name: openDiamondArrowDefinition.name }),
  makeDefinition: () => openDiamondArrowDefinition,
});
