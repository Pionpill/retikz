import type { CoreDependencyProvider } from '@retikz/core';
import { defineArrow } from '@retikz/core';

import { BuiltinExtensionArrowName } from '../constants';
import { buildFilledPath, buildHollowPath } from './marker-path';

/**
 * 实心方形箭头定义（`square`）
 * @description 绘制闭合实心正方形端点，连线衔接到方形后侧中点
 */
export const squareArrowDefinition = defineArrow({
  name: BuiltinExtensionArrowName.Square,
  backX: 0,
  lineContactX: 0,
  emit: context => [
    buildFilledPath(context, [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ]),
  ],
});

/** 实心方形箭头（`square`）的静态 Core 依赖提供者，用于向 Core 注册 `squareArrowDefinition` */
export const squareArrowProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'arrow', name: squareArrowDefinition.name }),
  makeDefinition: () => squareArrowDefinition,
});

/**
 * 空心方形箭头定义（`openSquare`）
 * @description 绘制闭合空心正方形端点，默认使用圆角拐点描边，连线衔接到方形后侧中点
 */
export const openSquareArrowDefinition = defineArrow({
  name: BuiltinExtensionArrowName.OpenSquare,
  hollow: true,
  backX: 1,
  lineContactX: 1,
  tipX: 9,
  emit: context => [
    buildHollowPath(
      context,
      [
        [1, 1],
        [9, 1],
        [9, 9],
        [1, 9],
      ],
      { lineJoin: 'round' },
    ),
  ],
});

/** 空心方形箭头（`openSquare`）的静态 Core 依赖提供者，用于向 Core 注册 `openSquareArrowDefinition` */
export const openSquareArrowProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'arrow', name: openSquareArrowDefinition.name }),
  makeDefinition: () => openSquareArrowDefinition,
});
