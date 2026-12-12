import type { IRTable } from '@retikz/table';
import { compileTable } from '@retikz/table';
import { renderToSvg } from '@retikz/vanilla';

import type { TableRenderer, TableRenderArtifactOptions, TableRenderArtifactResult, TableRenderOptions } from './types';

/** 执行表格编译与服务端 SVG 字符串渲染 */
const renderTableImpl = (
  spec: IRTable,
  options: TableRenderOptions | TableRenderArtifactOptions = {},
): string | TableRenderArtifactResult => {
  // 判断调用方是否请求同时返回布局清单产物
  const requestsArtifacts = (
    renderOptions: TableRenderOptions | TableRenderArtifactOptions,
  ): renderOptions is TableRenderArtifactOptions => renderOptions.artifacts === true;

  const data = options.datasets ?? {};
  const lowerOptions = options.lowerOptions ?? {};
  const result = compileTable(spec, data, {
    lower: lowerOptions,
    ...(options.theme === undefined ? {} : { theme: options.theme }),
    compile: options.compile,
  });
  const svg = renderToSvg(result.scene, { output: options.output, animation: options.animation });
  if (!requestsArtifacts(options)) return svg;

  return Object.freeze({ svg, manifest: result.manifest });
};

/** 同步编译单个表格 IR 并渲染为 SVG 字符串；当 `artifacts: true` 时一并返回同次布局清单 */
export const renderTable = renderTableImpl as TableRenderer;
