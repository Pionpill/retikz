import type { IRTable } from '@retikz/table';
import { prepareTableData, isRootTableArtifact } from '@retikz/table';
import { compileToScene, renderToSvg, scene } from '@retikz/vanilla';

import { RetikzTableVanillaError } from '../error';
import { embedTable } from '../spec';
import type { AsyncTableRenderer, TableRenderArtifactResult, TableRenderAsyncCommonOptions } from './types';

/** 异步完成表格数据准备，再同步编译并渲染为 SVG */
const renderTableAsyncImpl = async <TSource = never>(
  spec: IRTable,
  options: TableRenderAsyncCommonOptions<TSource> & { artifacts?: boolean } = {},
): Promise<string | TableRenderArtifactResult> => {
  const preparation = await prepareTableData(
    spec,
    {
      dataBindings:
        options.dataBindings ??
        Object.fromEntries(
          Object.entries(options.datasets ?? {}).map(([name, rows]) => [name, { kind: 'rows' as const, rows }]),
        ),
      dataTransformExecutor: options.dataTransformExecutor,
      signal: options.signal,
    },
    options.lowerOptions,
  );
  const input = embedTable(spec, { preparedData: await preparation.execute(), lowerOptions: options.lowerOptions });
  const result = compileToScene(
    scene({ ...(options.theme === undefined ? {} : { theme: options.theme }), children: [input] }),
    {
      compile: options.compile,
    },
  );
  const svg = renderToSvg(result.scene, { output: options.output, animation: options.animation });
  if (options.artifacts !== true) return svg;

  const artifacts = result.artifacts.filter(isRootTableArtifact);
  if (artifacts.length !== 1)
    throw new RetikzTableVanillaError(`Table expected exactly one root artifact, received ${artifacts.length}`);

  return Object.freeze({ svg, manifest: artifacts[0].value });
};

/** 异步准备数据并将单个表格 IR 渲染为 SVG 字符串；当 `artifacts: true` 时一并返回同次布局清单 */
export const renderTableAsync = renderTableAsyncImpl as AsyncTableRenderer;
