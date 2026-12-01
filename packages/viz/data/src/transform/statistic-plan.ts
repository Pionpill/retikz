import type { IRDataReducerOperation } from '../operators/reducer';
import { resolveReducerDependency } from '../operators/reducer';
import type { IRDataSelectorOperation } from '../operators/selector';
import { resolveSelectorDependency } from '../operators/selector';
import type { TransformSemanticContext } from './contract';

const planKey = Symbol('statistics plan');
type PlanRegistries = Pick<TransformSemanticContext, 'statisticsReducerRegistry' | 'rowSelectorRegistry'>;
type ScopedRegistries = PlanRegistries & {
  [planKey]?: {
    reducers?: Map<IRDataReducerOperation, ReturnType<typeof resolveReducerDependency>>;
    selectors?: Map<IRDataSelectorOperation, ReturnType<typeof resolveSelectorDependency>>;
  };
};

/** 仅在同一阶段内共享精确解析结果；不缓存外部请求或经过变换的操作 */
export const createStatisticPlanContext = (
  context: TransformSemanticContext,
): TransformSemanticContext & ScopedRegistries => ({
  ...context,
  [planKey]: {},
});

/** 根据本阶段注册的归约定义解析参数 */
export const resolvePlannedReducer = (operation: IRDataReducerOperation, context: ScopedRegistries) => {
  const scope = context[planKey];
  const cache = scope && (scope.reducers ??= new Map());
  const prior = cache?.get(operation);
  if (prior !== undefined) return prior;
  const resolved = resolveReducerDependency(operation, context.statisticsReducerRegistry);
  cache?.set(operation, resolved);
  return resolved;
};

/** 根据本阶段注册的选择定义解析参数 */
export const resolvePlannedSelector = (operation: IRDataSelectorOperation, context: ScopedRegistries) => {
  const scope = context[planKey];
  const cache = scope && (scope.selectors ??= new Map());
  const prior = cache?.get(operation);
  if (prior !== undefined) return prior;
  const resolved = resolveSelectorDependency(operation, context.rowSelectorRegistry);
  cache?.set(operation, resolved);
  return resolved;
};

/** 从同一已解析的指标提取输入字段 */
export const plannedReducerFields = (operation: IRDataReducerOperation, context: ScopedRegistries) => {
  const dependency = resolvePlannedReducer(operation, context);
  return dependency.definition.inputFields?.(dependency.operation as never) ?? [];
};

/** 从同一已解析的指标提取输出字段描述 */
export const plannedReducerOutputs = (operation: IRDataReducerOperation, context: ScopedRegistries) => {
  const dependency = resolvePlannedReducer(operation, context);
  return dependency.definition.outputs(dependency.operation as never);
};

/** 从同一已解析的选择操作提取输入字段 */
export const plannedSelectorFields = (operation: IRDataSelectorOperation, context: ScopedRegistries) => {
  const dependency = resolvePlannedSelector(operation, context);
  return dependency.definition.inputFields?.(dependency.operation as never) ?? [];
};
