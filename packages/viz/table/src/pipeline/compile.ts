import type { AnyCompositeDefinition, CompositeArtifact } from '@retikz/core';
import type { ExternalDatasets } from '@retikz/data';
import { isPropertyPathEqual } from '@retikz/foundation';
import { SceneReconciler } from '@retikz/reconciler';

import { RetikzTableError } from '../error';
import type { IRTable } from '../schemas';
import { TABLE_NAMESPACE, TableComposite } from '../schemas';
import { createTableCompositeDefinitions } from './resolve';
import type { CompileTableOptions, CompileTableResult, TableCompileArtifact } from './types';

/**
 * 判断组合编译产物是否来自单根表格场景的顶层 Table 节点
 *
 * @param artifact Core 编译产出的组合产物条目
 * @returns 当该产物属于顶层根 Table 节点时返回 `true`
 */
export const isRootTableArtifact = (artifact: CompositeArtifact): artifact is TableCompileArtifact =>
  artifact.namespace === TABLE_NAMESPACE &&
  artifact.type === TableComposite.Table &&
  isPropertyPathEqual(artifact.occurrence.sourcePath, ['children', 0]) &&
  artifact.occurrence.expansionPath.length === 0;

/**
 * 编译单根表格场景并返回完整编译结果与根表格布局清单
 *
 * @template TComposite 额外注册的组合定义类型联合，决定编译结果中可出现的扩展产物类型，默认为 `never`
 * @param spec 顶层表格组合 IR
 * @param datasets 供明细或自定义结构读取的外部数据集映射
 * @param options 主题、表格扩展定义与底层 Core 编译选项
 * @returns 已冻结的编译结果，附带顶层表格对应的只读布局清单 `manifest`
 * @throws {RetikzTableError} 当编译产物中未找到唯一的根表格清单，或表格结构、数据、布局阶段失败时抛出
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
