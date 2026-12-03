import type { ShapeDefinition } from '../../contract';
import { createProviderRegistry } from '../registry';
import { ellipseShape } from './ellipse';
import { polygon } from './polygon';
import { rectangle } from './rectangle';

/** 内置 shape provider 注册项；circle / diamond 是 IR 内置 shape preset，不占独立 provider key */
export const BUILTIN_SHAPES: ReadonlyMap<string, ShapeDefinition> = new Map([
  [rectangle.name, rectangle],
  [ellipseShape.name, ellipseShape],
  [polygon.name, polygon],
]);

/**
 * 构建节点形状（shape）定义注册表（内置形状先注册，自定义形状后注册）
 * @param shapes 可选的自定义节点形状定义列表
 * @returns 按名称索引的只读形状注册表
 * @throws 存在重复名称时抛出 `RetikzCoreError`
 */
export const resolveShapeRegistry = (shapes?: ReadonlyArray<ShapeDefinition>): ReadonlyMap<string, ShapeDefinition> =>
  createProviderRegistry({
    capability: 'shape',
    builtins: BUILTIN_SHAPES,
    custom: shapes,
    keyOf: definition => definition.name,
  });
