import { RetikzDataError } from '../error';
import type { DataTransformResult } from '../model';
import type { AnyTransformImplementation, DataTransformResolution } from '../transform';
import { BUILTIN_TRANSFORM_IMPLEMENTATIONS, extractTransformKind } from '../transform';
import type {
  DataTransformExecutionOptions,
  DataTransformExecutor,
  DataTransformInputDescriptor,
  DataTransformPreparation,
  DataTransformRequestOptions,
  DataTransformStageImplementation,
  InputDataTransformStage,
  DataTransformStageSupport,
  DataTransformImplementationProvider,
} from './contract';
import { createLocalTransformPreparation } from './local';
import { resolveDataExecution } from './policy';
import { PreparedTransformPlan } from './prepared-plan';
import { assertDataTransformModel, assertDataExecutionActive, hasDataProvenance } from './result';

/**
 * 将实际阶段输入投影为仅含源句柄或字段模型的预检描述
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 * @param input 实际源输入或上游计算结果
 * @returns 供 `prepare` 使用的预检输入描述
 */
export const describeDataTransformInput = <TSource>(
  input: InputDataTransformStage<TSource>,
): DataTransformInputDescriptor<TSource> =>
  input.kind === 'source' ? input : { kind: 'result', model: input.result.model };

/** 复用注册环境；请求计划与执行状态由独立实例持有 */
class TransformExecutor<TSource> implements DataTransformExecutor<TSource> {
  private readonly providers = new Map<string, DataTransformImplementationProvider<TSource>>();
  private readonly implementations = new Map<string, AnyTransformImplementation>();

  constructor(private readonly options: DataTransformExecutionOptions<TSource>) {
    this.prepare = this.prepare.bind(this);
    for (const registration of options.externalProviders ?? []) {
      if (this.providers.has(registration.name))
        throw new RetikzDataError(`data: duplicate external provider "${registration.name}"`);
      this.providers.set(registration.name, registration.provider);
    }

    for (const implementation of [...BUILTIN_TRANSFORM_IMPLEMENTATIONS, ...(options.transformImplementations ?? [])]) {
      const kind = extractTransformKind(implementation.definition.schema);
      if (this.implementations.has(kind))
        throw new RetikzDataError(`data: duplicate implementation registration: "${kind}"`);
      this.implementations.set(kind, implementation);
    }
  }

  /** 固定本请求的全部阶段选择；预检期间不执行数据计算 */
  async prepare(
    descriptor: DataTransformInputDescriptor<TSource>,
    resolution: DataTransformResolution,
    request: DataTransformRequestOptions = {},
  ): Promise<DataTransformPreparation<TSource>> {
    assertDataExecutionActive(request.signal);
    assertDataTransformModel(resolution.inputModel, descriptor.model);
    const options = this.options;
    const selected: Array<DataTransformStageImplementation<TSource>> = [];
    const localStages = new Set<number>();
    const plan = new PreparedTransformPlan(
      descriptor,
      resolution,
      request,
      options.materializeSource,
      selected,
      localStages,
    );
    const requirements = plan.requirements;
    let prepareLocal: ReturnType<typeof createLocalTransformPreparation<TSource>> | undefined;
    let inputDescriptor = descriptor;
    for (const [operationIndex, stage] of resolution.stages.entries()) {
      assertDataExecutionActive(request.signal);
      const policy = resolveDataExecution(options.dataExecution, request.dataExecution, stage.dataExecution);
      let support: DataTransformStageSupport<TSource> | undefined;
      if (policy.mode !== 'builtin') {
        const provider = policy.external === undefined ? undefined : this.providers.get(policy.external);
        if (provider === undefined)
          throw new RetikzDataError(`data: external provider "${policy.external ?? ''}" is not registered`, {
            operationIndex,
          });

        try {
          support = await provider.resolve(stage, {
            operationIndex,
            input: inputDescriptor,
            requirements,
            signal: request.signal,
          });
        } catch (cause) {
          throw new RetikzDataError(`data: capability query failed at index ${operationIndex}`, {
            cause,
            operationIndex,
          });
        }

        assertDataExecutionActive(request.signal);
        if (support.kind === 'unsupported' && support.diagnostics.length === 0)
          throw new RetikzDataError('data: unsupported provider must return diagnostics', { operationIndex });
        if (support.kind === 'unsupported' && policy.mode === 'external') return support;
      }

      if (support === undefined || support.kind === 'unsupported') {
        const implementation = this.implementations.get(stage.operation.kind);
        if (implementation === undefined)
          return {
            kind: 'unsupported',
            diagnostics: [
              {
                code: 'NO_LOCAL_IMPLEMENTATION',
                operationIndex,
                message: `data: "${stage.operation.kind}" has no local implementation`,
              },
            ],
          };

        if (implementation.definition !== stage.definition)
          throw new RetikzDataError(
            `data: implementation "${stage.operation.kind}" references a different Definition`,
            { operationIndex },
          );

        const local = (prepareLocal ??= createLocalTransformPreparation(options, this.implementations))(stage);
        if (local === undefined)
          return {
            kind: 'unsupported',
            diagnostics: [
              {
                code: 'NO_LOCAL_DEPENDENCY',
                operationIndex,
                message: `data: "${stage.operation.kind}" has no local implementation for all dependencies`,
              },
            ],
          };

        if (inputDescriptor.kind === 'source' && options.materializeSource === undefined)
          return {
            kind: 'unsupported',
            diagnostics: [
              {
                code: 'NO_MATERIALIZER',
                operationIndex,
                message: 'data: native source requires materializeSource for local execution',
              },
            ],
          };

        localStages.add(operationIndex);
        support = {
          kind: 'supported',
          implementation: plan.bindLocalStage(stage, operationIndex, local),
        };
      }

      if (support.implementation.definition !== stage.definition)
        throw new RetikzDataError('data: provider returned a different semantic Definition', { operationIndex });

      selected.push(support.implementation);
      inputDescriptor = { kind: 'result', model: stage.outputModel };
    }

    if (resolution.stages.length === 0 && descriptor.kind === 'source' && options.materializeSource === undefined)
      return {
        kind: 'unsupported',
        diagnostics: [
          { code: 'NO_MATERIALIZER', message: 'data: empty native source plan requires materializeSource' },
        ],
      };
    return plan;
  }
}

/**
 * 创建数据变换执行器，将能力预检与实际数据计算分离
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源；默认 `never` 表示不接入原生源
 * @param options 默认执行策略、本地计算实现与具名外部提供者；省略时仅使用内置本地计算
 * @returns 可执行 `prepare` 预检并绑定执行的 `DataTransformExecutor`
 * @throws {RetikzDataError} 外部提供者名称重复或本地计算实现重复注册
 * @example
 * ```ts
 * import { createDataTransformExecutor, executeDataTransforms, resolveDataTransforms } from '@retikz/data';
 *
 * const executor = createDataTransformExecutor();
 * const model = [{ name: 'sales', type: 'continuous' as const }];
 * const resolution = resolveDataTransforms(
 *   [{ operation: { kind: 'sort', params: { field: 'sales', order: 'descending' } } }],
 *   model,
 * );
 * const result = await executeDataTransforms(
 *   { kind: 'result', result: { rows: [{ sales: 10 }, { sales: 30 }], model } },
 *   resolution,
 *   executor,
 * );
 * ```
 */
export const createDataTransformExecutor = <TSource = never>(
  options: DataTransformExecutionOptions<TSource> = {},
): DataTransformExecutor<TSource> => new TransformExecutor(options);

/**
 * 统一异步变换执行入口：先完成能力预检，确认通过后再绑定并执行一次
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 * @param input 本次实际源输入或上游计算结果
 * @param resolution 语义解析完成的变换计划
 * @param executor 承担能力预检与阶段计算的执行器
 * @param options 本次请求的执行策略、溯源要求、血缘配置与取消信号
 * @returns 所有阶段执行并校验完成后的结果 Promise
 * @throws {RetikzDataError} 预检不支持、输入不匹配、阶段计算失败、结果校验不通过或请求被取消时拒绝 Promise
 */
export const executeDataTransforms = async <TSource>(
  input: InputDataTransformStage<TSource>,
  resolution: DataTransformResolution,
  executor: DataTransformExecutor<TSource>,
  options: DataTransformRequestOptions = {},
): Promise<DataTransformResult> => {
  const ready = await executor.prepare(describeDataTransformInput(input), resolution, {
    ...options,
    provenance: options.provenance === true || hasDataProvenance(input),
  });
  if (ready.kind === 'unsupported')
    throw new RetikzDataError(ready.diagnostics.map(diagnostic => diagnostic.message).join('; '), {
      operationIndex: ready.diagnostics[0]?.operationIndex,
    });

  return ready.bind(input).execute();
};
