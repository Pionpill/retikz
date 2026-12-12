import type { AnyCellPresentationDefinition } from '../../contract';
import { TEXT_CELL_PRESENTATION } from './text';

/** 内置单元格呈现器定义列表 */
export const BUILTIN_CELL_PRESENTATIONS: ReadonlyArray<AnyCellPresentationDefinition> = [TEXT_CELL_PRESENTATION];
