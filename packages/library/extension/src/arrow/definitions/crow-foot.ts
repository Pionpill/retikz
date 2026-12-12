import type { CoreDependencyProvider } from '@retikz/core';
import { defineArrow } from '@retikz/core';

import { BuiltinExtensionArrowName } from '../constants';
import { buildOpenStrokePath } from './marker-path';

/**
 * 三叉端点定义（`crowFoot`）
 * @description 由三条从尾部公共起点向尖端扇形展开的描边直线组成，采用空心描边样式，连线衔接到三叉汇合的尾部顶点
 */
export const crowFootArrowDefinition = defineArrow({
  name: BuiltinExtensionArrowName.CrowFoot,
  hollow: true,
  backX: 1,
  lineContactX: 1,
  tipX: 9,
  emit: context => [
    buildOpenStrokePath(context, [
      { from: [1, 5], to: [9, 1] },
      { from: [1, 5], to: [9, 5] },
      { from: [1, 5], to: [9, 9] },
    ]),
  ],
});

/** 三叉端点（`crowFoot`）的静态 Core 依赖提供者，用于向 Core 注册 `crowFootArrowDefinition` */
export const crowFootArrowProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'arrow', name: crowFootArrowDefinition.name }),
  makeDefinition: () => crowFootArrowDefinition,
});
