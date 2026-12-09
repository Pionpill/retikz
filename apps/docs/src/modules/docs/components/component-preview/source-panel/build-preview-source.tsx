import * as vanilla from '../vanilla-preview';
import { preparePreviewSource } from './prepare-preview-source';
import type { BuildPreviewSourceInput } from './prepare-preview-source';

export type { BuildPreviewSourceInput, BuildPreviewSourceResult } from './prepare-preview-source';

/** 源码面板打开后才加载 Vanilla 生成器。 */
export const buildPreviewSource = (input: BuildPreviewSourceInput) => preparePreviewSource(input, vanilla);
