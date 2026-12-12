import type { ChartEncodingResolution, ChartEncodingResolveContext } from '../../contract/recipe';
import type { IRChartSource } from '../../schemas';
import { resolveChartEncodingScales } from './scale';
import { resolveChartEncodingTransforms } from './transform';
import type { ChartEncodingFieldConsumer } from './types';

/**
 * 将配方的精确字段映射解析为直接字段绑定、派生聚合变换与比例尺连接
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @template TEncodingSlot 当前配方允许的字段映射槽位名称
 * @template TConsumerSlot 当前消费方实际使用的字段映射槽位子集
 * @param context 包含已校验 Chart Source、字段映射与运行期注册表的解析上下文
 * @param encodingSlots 当前配方的有序编码槽位列表
 * @param consumers 各编码槽位对应的字段与比例尺消费声明
 * @returns 包含直接字段投影、聚合变换与比例尺绑定的解析结果
 */
export const resolveChartEncodingMappings = <
  TSource extends IRChartSource,
  TEncodingSlot extends Extract<keyof TSource['recipe']['encodings'], string>,
  TConsumerSlot extends TEncodingSlot,
>(
  context: ChartEncodingResolveContext<TSource>,
  encodingSlots: ReadonlyArray<TEncodingSlot>,
  consumers: ReadonlyArray<ChartEncodingFieldConsumer<TConsumerSlot>>,
): ChartEncodingResolution => {
  const transforms = resolveChartEncodingTransforms(context, encodingSlots, consumers);
  const scales = resolveChartEncodingScales(context, consumers, transforms.encodings);

  return {
    encodings: transforms.encodings,
    transform: transforms.records.map(record => ({
      operation: record.operation,
    })),
    scales: scales.scales,
    extensionScales: scales.extensionScales,
    positionScales: scales.positionScales,
    removedRecipeScales: scales.removedRecipeScales,
  };
};
