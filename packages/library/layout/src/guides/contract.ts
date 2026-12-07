import type { IRChild, CssColorValue } from '@retikz/core';

import type { LayoutArtifact } from '../types';

/** 由当前布局实例的最终局部几何生成辅助图元，不进入持久化 IR */
export type LayoutGuides = (
  artifact: LayoutArtifact,
  appearance: Readonly<{ color: CssColorValue }>,
) => ReadonlyArray<IRChild>;
