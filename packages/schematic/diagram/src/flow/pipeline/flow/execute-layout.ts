import { cloneAndFreezeJson } from '@retikz/foundation';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type {
  InputFlowLayoutContainer,
  FlowLayoutDefinition,
  FlowLayoutExecutionContext,
  InputFlowLayoutComputation,
  FlowLayoutOutput,
} from '../../contract';
import type { PlacementRecord } from './layout-output';
import {
  invalidOutput,
  flattenElements,
  assertPlacementInput,
  resolvePlacementOutput,
  assertRecordedPlacements,
  resolveFlowLayoutOutput,
} from './layout-output';

const callbackFailed = (definition: FlowLayoutDefinition, reason: string, cause?: unknown): never => {
  throw new RetikzDiagramError({
    code: RetikzDiagramErrorCode.ProviderDefinitionCallbackFailed,
    message: `Flow Layout Definition '${definition.name}' callback failed: ${reason}`,
    details: { capability: 'flow-layout', definition: definition.name, reason },
    cause,
  });
};

/**
 * 在深拷贝并冻结的输入隔离环境下同步执行 Flow 布局定义，校验全部元素边界、固定容器调用记录与关系路由约束
 *
 * @param definition 选定的 Flow 布局定义
 * @param input 已测量的布局计算输入
 * @param placementContext 提供端点查询、穿点解析与固定容器排列的执行上下文
 * @returns 深冻结且通过全部契约校验的布局输出
 * @throws {RetikzDiagramError} 回调抛出异常时抛出 `DIAGRAM_PROVIDER_DEFINITION_CALLBACK_FAILED`；输出包含非 JSON 数据或违反任意几何与调用契约时抛出 `DIAGRAM_FLOW_LAYOUT_OUTPUT_INVALID`
 */
export const executeFlowLayout = (
  definition: FlowLayoutDefinition,
  input: InputFlowLayoutComputation,
  placementContext?: FlowLayoutExecutionContext,
): FlowLayoutOutput => {
  const inputSnapshot = cloneAndFreezeJson(input, `Flow Layout Definition '${definition.name}' input`);
  const layouts = new Map(
    flattenElements(inputSnapshot.elements)
      .filter((element): element is InputFlowLayoutContainer => element.kind === 'layout')
      .map(element => [element.id, element]),
  );
  const placements = new Map<string, PlacementRecord>();

  const executionContext: FlowLayoutExecutionContext = Object.freeze({
    resolveEndpoint: query => {
      if (placementContext === undefined)
        return invalidOutput(definition, ['relations'], 'Endpoint query context is unavailable.');
      return cloneAndFreezeJson(placementContext.resolveEndpoint(cloneAndFreezeJson(query)));
    },
    resolveRoutePoints: query => {
      if (placementContext === undefined)
        return invalidOutput(definition, ['relations'], 'Route point query context is unavailable.');
      return cloneAndFreezeJson(placementContext.resolveRoutePoints(cloneAndFreezeJson(query)));
    },
    placeLayout: value => {
      const layoutId = value.layout.id;
      const expected = layouts.get(layoutId);
      if (expected === undefined) {
        return invalidOutput(definition, ['layouts', layoutId], 'placeLayout referenced an unknown Layout.', [
          layoutId,
        ]);
      }

      if (placements.has(layoutId)) {
        return invalidOutput(
          definition,
          ['layouts', layoutId],
          'each authored Layout must call placeLayout exactly once.',
          [layoutId],
        );
      }

      assertPlacementInput(definition, expected, value);
      if (placementContext === undefined) {
        return invalidOutput(definition, ['layouts', layoutId], 'Layout placement context is unavailable.', [layoutId]);
      }

      const placementInput = cloneAndFreezeJson(value, `Flow Layout '${layoutId}' placement input`);
      const placementOutput = resolvePlacementOutput(
        definition,
        placementInput,
        cloneAndFreezeJson(placementContext.placeLayout(placementInput), `Flow Layout '${layoutId}' placement output`),
      );
      const output = cloneAndFreezeJson(placementOutput);
      placements.set(layoutId, { input: placementInput, output });

      return output;
    },
  });

  let callbackOutput: FlowLayoutOutput;

  try {
    callbackOutput = definition.layout(inputSnapshot, executionContext);
  } catch (cause) {
    if (
      cause instanceof RetikzDiagramError &&
      (cause.code === RetikzDiagramErrorCode.FlowLayoutOutputInvalid ||
        cause.code === RetikzDiagramErrorCode.FlowMaterializationFailed ||
        cause.code === RetikzDiagramErrorCode.FlowBezierRouteUnavailable ||
        cause.code === RetikzDiagramErrorCode.FlowConstraintUnsatisfiable)
    )
      throw cause;

    return callbackFailed(definition, 'layout callback threw.', cause);
  }

  let detachedOutput: FlowLayoutOutput;

  try {
    detachedOutput = cloneAndFreezeJson(callbackOutput, `Flow Layout Definition '${definition.name}' output`);
  } catch (cause) {
    return invalidOutput(definition, [], 'output must contain only JSON-safe plain data.', undefined, cause);
  }

  const output = cloneAndFreezeJson(
    resolveFlowLayoutOutput(definition, inputSnapshot, detachedOutput, executionContext),
  );
  assertRecordedPlacements(definition, inputSnapshot, output, placements);

  for (const [index, relation] of inputSnapshot.relations.entries()) {
    if (relation.routing.kind !== 'smooth') continue;

    const route = output.relations[index].route;
    const expected = executionContext.resolveRoutePoints({
      elements: output.elements,
      source: output.relations[index].source,
      target: output.relations[index].target,
      points: relation.routing.points,
    });
    if (
      route.kind !== 'smooth' ||
      route.tension !== relation.routing.tension ||
      route.points.length !== expected.length ||
      route.points.some(
        (point, pointIndex) => point[0] !== expected[pointIndex][0] || point[1] !== expected[pointIndex][1],
      )
    ) {
      invalidOutput(
        definition,
        ['relations', index, 'route'],
        'smooth route must preserve all resolved knots, order and tension.',
        [relation.source.id, relation.target.id],
      );
    }
  }

  return output;
};
