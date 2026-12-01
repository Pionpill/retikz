import type { AnyCompositeDefinition } from '@retikz/core';
import type { ExternalDatasets } from '@retikz/data';
import { isPropertyPathEqual } from '@retikz/foundation';
import { SceneReconciler } from '@retikz/reconciler';
import type { CompositeArtifact } from '@retikz/reconciler';

import { RetikzTableError } from '../error';
import type { IRTable } from '../schemas';
import { TABLE_NAMESPACE, TableComposite } from '../schemas';
import { createTableCompositeDefinitions } from './resolve';
import type { CompileTableOptions, CompileTableResult, TableCompileArtifact } from './types';

/** 判断编译产物是否属于独立场景的根 Table，而非嵌套实例 */
export const isRootTableArtifact = (artifact: CompositeArtifact): artifact is TableCompileArtifact =>
  artifact.namespace === TABLE_NAMESPACE &&
  artifact.type === TableComposite.Table &&
  isPropertyPathEqual(artifact.occurrence.sourcePath, ['children', 0]) &&
  artifact.occurrence.expansionPath.length === 0;

/**
 * 编译 canonical 单根 Table Scene，并返回同次 compile 的精确根 manifest
 * @template TComposite 额外注册的组合定义类型联合，决定编译结果中可出现的扩展产物类型；默认 never
 */
export const compileTable = <const TComposite extends AnyCompositeDefinition = never>(
  spec: IRTable,
  datasets: ExternalDatasets,
  options: CompileTableOptions<TComposite> = {},
): CompileTableResult<TComposite> => {
  const compileOptions = options.compile ?? {};
  const tableDefinitions = createTableCompositeDefinitions(datasets, options.lower);
  const composites = [...tableDefinitions, ...(compileOptions.composites ?? [])];
  const result = (() => {
    const reconciler = new SceneReconciler({
      ...compileOptions,
      composites,
    });
    try {
      return reconciler.mount({
        type: 'scene',
        version: 1,
        ...(options.theme === undefined ? {} : { theme: options.theme }),
        children: [spec],
      }).compilation.result;
    } finally {
      reconciler.dispose();
    }
  })();
  const matches = result.artifacts.filter(isRootTableArtifact);
  if (matches.length !== 1) {
    throw new RetikzTableError(
      `table: compileTable expected exactly one root table.table artifact, received ${matches.length}`,
    );
  }

  return Object.freeze({ ...result, manifest: matches[0].value });
};
