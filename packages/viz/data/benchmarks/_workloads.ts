import {
  DEFAULT_TRANSFORM_CONTEXT,
  resolveTransformRegistry,
  resolveTransformImplementationRegistry,
  resolveStatisticsReducerImplementationRegistry,
  resolveRowSelectorImplementationRegistry,
  resolveRegressionImplementationRegistry,
  resolveStatisticsReducerRegistry,
  resolveRowSelectorRegistry,
  resolveRegressionRegistry,
} from '@retikz/data';
import type { DataTransformModel, IRDataTransform } from '@retikz/data';

import { defineBenchmark } from '../../../../scripts/benchmarks/scenario';
import type { BenchmarkExecution } from '../../../../scripts/benchmarks/scenario';
import { dataDimensions } from './_dimensions';

/** 同一按行计算场景保持输入条件不变，依次对比三个行数档 */
export const rowCounts = [1_000, 10_000, 100_000] as const;

/** 注册一次完整的同步操作；行数表示输入行数而非重复执行次数 */
export const dataBench = <T>(
  module: string,
  operation: string,
  size: string,
  setup: () => BenchmarkExecution<T>,
): void => {
  const [quantity, ...conditions] = size.split(',');
  const sampleLimit = quantity === 'rows=100000' ? 1 : quantity === 'rows=10000' ? 10 : undefined;
  defineBenchmark(
    {
      id: [module, operation, ...conditions, quantity].join('/'),
      dimensions: dataDimensions(module, operation, size),
      sampleLimit,
    },
    setup,
  );
};

/** 在十进制行数档位中构造无重复的乱序 x，保持可独立验证的线性关系 */
export const makeRows = (count: number, groups = 10, skewed = false) =>
  Array.from({ length: count }, (_, index) => {
    const x = (index * 7919) % count;
    const group = skewed && index % 10 !== 0 ? 0 : (skewed ? Math.floor(index / 10) : index) % groups;
    return { group: 'g' + group, x, y: 2 * x + 1 };
  });

/** 与已绑定的宿主 DataView 一致，模型无须从行键重新推断 */
export const model: DataTransformModel = [
  { name: 'group', type: 'categorical' },
  { name: 'x', type: 'continuous' },
  { name: 'y', type: 'continuous' },
];

/** 在 setup 中准备宿主可复用的语义和实现注册表 */
export const prepareOptions = () => {
  const registry = resolveTransformRegistry();
  return {
    registry,
    context: {
      ...DEFAULT_TRANSFORM_CONTEXT,
      transformImplementationRegistry: resolveTransformImplementationRegistry(registry),
      statisticsReducerRegistry: resolveStatisticsReducerRegistry(),
      statisticsReducerImplementationRegistry: resolveStatisticsReducerImplementationRegistry(),
      rowSelectorRegistry: resolveRowSelectorRegistry(),
      rowSelectorImplementationRegistry: resolveRowSelectorImplementationRegistry(),
      regressionRegistry: resolveRegressionRegistry(),
      regressionImplementationRegistry: resolveRegressionImplementationRegistry(),
    },
  };
};

/** 操作声明经同一 definition 解析后才交给其异构计算回调，计时不含注册和解析 */
export const prepareTransform = (operation: IRDataTransform) => {
  const { context } = prepareOptions();
  const implementation = context.transformImplementationRegistry.get(operation.kind);
  if (!implementation) throw new Error('Missing benchmark transform: ' + operation.kind);
  const parsed = implementation.definition.schema.parse(operation);
  return (rows: Parameters<typeof implementation.apply>[0]) => implementation.apply(rows, parsed as never, context);
};
