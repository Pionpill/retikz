import type { CoreDependencyProvider } from '@retikz/core';
import { defineArrow } from '@retikz/core';

import { BuiltinExtensionArrowName } from '../constants';
import { buildOpenStrokePath } from './marker-path';

/**
 * 垂直阻断线端点定义（`bar`）
 * @description 在路径末端绘制一条垂直于连线切线方向的描边短线，采用空心描边样式，连线终点直接衔接到该短线处
 */
export const barArrowDefinition = defineArrow({
  name: BuiltinExtensionArrowName.Bar,
  hollow: true,
  backX: 9,
  lineContactX: 9,
  tipX: 9,
  emit: context => [
    buildOpenStrokePath(context, [
      {
        from: [9, 1],
        to: [9, 9],
      },
    ]),
  ],
});

/** 垂直阻断线端点（`bar`）的静态 Core 依赖提供者，用于向 Core 注册 `barArrowDefinition` */
export const barArrowProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'arrow', name: barArrowDefinition.name }),
  makeDefinition: () => barArrowDefinition,
});
