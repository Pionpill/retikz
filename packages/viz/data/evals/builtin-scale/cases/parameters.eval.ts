import type { JsonObject } from '@retikz/foundation';

import type { BuiltinDataScale } from '../../../src';
import type { DataEvalCase } from '../../create-suite';

/** 按当前选定的映射定义出题，不把注册参数藏在开放 JSON 中 */
export const parameterCases: Record<BuiltinDataScale, Array<DataEvalCase<JsonObject>>> = {
  linear: [
    {
      id: 'linear-1',
      task: 'linear 映射：使用颜色插值，美化输入域端点，不夹紧超域输入。',
      expected: {
        interpolation: 'color',
        nice: true,
        clamp: false,
      },
      contrastId: 'linear-2',
    },
    {
      id: 'linear-2',
      task: 'linear 映射：使用数值插值，夹紧超域输入，不调整端点。',
      expected: {
        interpolation: 'number',
        clamp: true,
        nice: false,
      },
      contrastId: 'linear-1',
    },
  ],
  log: [
    {
      id: 'log-1',
      task: 'log 映射：以 2 为底，夹紧超域值，调整端点为整齐刻度。',
      expected: {
        base: 2,
        clamp: true,
        nice: true,
      },
      contrastId: 'log-2',
    },
    {
      id: 'log-2',
      task: 'log 映射：仅把底数改为 5。',
      expected: {
        base: 5,
      },
      contrastId: 'log-1',
    },
  ],
  pow: [
    {
      id: 'pow-1',
      task: 'pow 映射：取三次幂，夹紧超域值，美化端点。',
      expected: {
        exponent: 3,
        clamp: true,
        nice: true,
      },
      contrastId: 'pow-2',
    },
    {
      id: 'pow-2',
      task: 'pow 映射：仅取四次幂。',
      expected: {
        exponent: 4,
      },
      contrastId: 'pow-1',
    },
  ],
  symlog: [
    {
      id: 'symlog-1',
      task: 'symlog 映射：过零附近的常数取 2，美化端点，夹紧超域值。',
      expected: {
        constant: 2,
        nice: true,
        clamp: true,
      },
      contrastId: 'symlog-2',
    },
    {
      id: 'symlog-2',
      task: 'symlog 映射：仅把过零附近的常数改为 0.5。',
      expected: {
        constant: 0.5,
      },
      contrastId: 'symlog-1',
    },
  ],
  ordinal: [
    {
      id: 'ordinal-1',
      task: 'ordinal 映射：未知类别扩展输入域；从输出序列下标 1 起，每次跨 3 项。',
      expected: {
        unknown: 'extend',
        step: 3,
        offset: 1,
      },
      contrastId: 'ordinal-2',
    },
    {
      id: 'ordinal-2',
      task: 'ordinal 映射：未知类别返回缺失，不扩展输入域。',
      expected: {
        unknown: 'missing',
      },
      contrastId: 'ordinal-1',
    },
  ],
  band: [
    {
      id: 'band-1',
      task: 'band 映射：内部空隙取 0.2，外侧留白取 0.4，剩余空间对齐到起端。',
      expected: {
        paddingInner: 0.2,
        paddingOuter: 0.4,
        align: 0,
      },
      contrastId: 'band-2',
    },
    {
      id: 'band-2',
      task: 'band 映射：只在带之间留 0.4 的空隙。',
      expected: {
        paddingInner: 0.4,
      },
      contrastId: 'band-1',
    },
  ],
  point: [
    {
      id: 'point-1',
      task: 'point 映射：端点留白取 0.2，剩余空间对齐到末端。',
      expected: {
        padding: 0.2,
        align: 1,
      },
      contrastId: 'point-2',
    },
    {
      id: 'point-2',
      task: 'point 映射：只设置向起端对齐。',
      expected: {
        align: 0,
      },
      contrastId: 'point-1',
    },
  ],
  threshold: [
    {
      id: 'threshold-1',
      task: 'threshold 映射：用 3 和 11 作为相邻档位的两个分界点。',
      expected: {
        breakpoints: [3, 11],
      },
      contrastId: 'threshold-2',
    },
    {
      id: 'threshold-2',
      task: 'threshold 映射：只在零处分界。',
      expected: {
        breakpoints: [0],
      },
      contrastId: 'threshold-1',
    },
  ],
  sqrt: [
    {
      id: 'sqrt-1',
      task: 'sqrt 映射：只调整域端点到整齐刻度。',
      expected: {
        nice: true,
      },
      contrastId: 'sqrt-2',
    },
    {
      id: 'sqrt-2',
      task: 'sqrt 映射：只限制超出输入域的值，不扩展输出。',
      expected: {
        clamp: true,
      },
      contrastId: 'sqrt-1',
    },
  ],
  radial: [
    {
      id: 'radial-1',
      task: 'radial 映射：只调整域端点到整齐刻度。',
      expected: {
        nice: true,
      },
      contrastId: 'radial-2',
    },
    {
      id: 'radial-2',
      task: 'radial 映射：只限制超出输入域的值，不扩展输出。',
      expected: {
        clamp: true,
      },
      contrastId: 'radial-1',
    },
  ],
  time: [
    {
      id: 'time-1',
      task: 'time 映射：只调整域端点到整齐刻度。',
      expected: {
        nice: true,
      },
      contrastId: 'time-2',
    },
    {
      id: 'time-2',
      task: 'time 映射：只限制超出输入域的值，不扩展输出。',
      expected: {
        clamp: true,
      },
      contrastId: 'time-1',
    },
  ],
  quantile: [
    {
      id: 'quantile-1',
      task: 'quantile 映射：显式分为 4 档。',
      expected: {
        count: 4,
      },
      contrastId: 'quantile-2',
    },
    {
      id: 'quantile-2',
      task: 'quantile 映射：档数随输出范围，不显式指定。',
      expected: {},
      contrastId: 'quantile-1',
    },
  ],
  quantize: [
    {
      id: 'quantize-1',
      task: 'quantize 映射：显式分为 4 档。',
      expected: {
        count: 4,
      },
      contrastId: 'quantize-2',
    },
    {
      id: 'quantize-2',
      task: 'quantize 映射：档数随输出范围，不显式指定。',
      expected: {},
      contrastId: 'quantize-1',
    },
  ],
  sequential: [
    {
      id: 'sequential-1',
      task: 'sequential 映射：使用宿主提供的 ocean 配色方案。',
      expected: {
        scheme: 'ocean',
      },
      contrastId: 'sequential-2',
    },
    {
      id: 'sequential-2',
      task: 'sequential 映射：不指定命名方案，使用提供的范围。',
      expected: {},
      contrastId: 'sequential-1',
    },
  ],
  diverging: [
    {
      id: 'diverging-1',
      task: 'diverging 映射：使用宿主提供的 ocean 配色方案。',
      expected: {
        scheme: 'ocean',
      },
      contrastId: 'diverging-2',
    },
    {
      id: 'diverging-2',
      task: 'diverging 映射：不指定命名方案，使用提供的范围。',
      expected: {},
      contrastId: 'diverging-1',
    },
  ],
};
