import type { CoreDependencyProvider } from '@retikz/core';
import { defineArrow } from '@retikz/core';

import { BuiltinExtensionArrowName } from '../constants';
import { buildFilledPath, buildHollowPath } from './marker-path';

/**
 * 实心风筝形箭头定义（`kite`）
 * @description 绘制前端较长、后端较短的不对称闭合实心菱形端点，最宽处偏向尾部，连线衔接到尾部顶点，默认长度为 `11`、默认宽度为 `6`
 */
export const kiteArrowDefinition = defineArrow({
  name: BuiltinExtensionArrowName.Kite,
  backX: 0,
  lineContactX: 0,
  defaultLength: 11,
  defaultWidth: 6,
  emit: context => [
    buildFilledPath(context, [
      [0, 5],
      [2.5, 0],
      [10, 5],
      [2.5, 10],
    ]),
  ],
});

/** 实心风筝形箭头（`kite`）的静态 Core 依赖提供者，用于向 Core 注册 `kiteArrowDefinition` */
export const kiteArrowProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'arrow', name: kiteArrowDefinition.name }),
  makeDefinition: () => kiteArrowDefinition,
});

/**
 * 空心风筝形箭头定义（`openKite`）
 * @description 绘制前端较长、后端较短的不对称闭合空心菱形端点，默认使用圆角拐点描边，连线衔接到尾部顶点，默认长度为 `11`、默认宽度为 `6`
 */
export const openKiteArrowDefinition = defineArrow({
  name: BuiltinExtensionArrowName.OpenKite,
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
        [3, 1],
        [9, 5],
        [3, 9],
      ],
      { lineJoin: 'round' },
    ),
  ],
});

/** 空心风筝形箭头（`openKite`）的静态 Core 依赖提供者，用于向 Core 注册 `openKiteArrowDefinition` */
export const openKiteArrowProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'arrow', name: openKiteArrowDefinition.name }),
  makeDefinition: () => openKiteArrowDefinition,
});
