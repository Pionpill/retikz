import type { JsonObject } from '@retikz/foundation';
import type { CenteredBox, Position } from '@retikz/math';
import { describe, expect, it } from 'vitest';
import type { ZodType } from 'zod';
import { number, object, strictObject, string } from 'zod';

import type { ScenePrimitive, ShapeDefinition } from '../../../../../core/src/contract';
import { defineShape } from '../../../../../core/src/contract';
import type { IRScene } from '../../../../../core/src/schemas';
import { NodeSchema, ShapeRefSchema, ShapeValueSchema } from '../../../../../core/src/schemas';
import { compileTestResult } from '../../../helpers/compilation';
import { flattenPrims } from '../../../helpers/flatten';

const findByType = <T extends ScenePrimitive['type']>(
  prims: Array<ScenePrimitive>,
  type: T,
): Extract<ScenePrimitive, { type: T }> | undefined =>
  flattenPrims(prims).find((p): p is Extract<ScenePrimitive, { type: T }> => p.type === type);

/** 参数化测试形状：strictObject({ r:number })；circumscribe 据 r 返回精确 AABB；emit 一个 ellipse */
const ringShape = (): ShapeDefinition =>
  defineShape({
    name: 'ring',
    paramsSchema: strictObject({ r: number() }),
    computeCircumscribedGeometry: (_hw, _hh, params) => ({ halfWidth: params.r, halfHeight: params.r }),
    computeBoundaryPoint: (rect: CenteredBox, _toward: Position, params): Position => [rect.x + params.r, rect.y],
    resolveAnchor: (rect: CenteredBox, name) => (name === 'center' ? [rect.x, rect.y] : undefined),
    *emit(rect: CenteredBox, _style, _round, params): Iterable<ScenePrimitive> {
      yield {
        type: 'ellipse',
        cx: rect.x,
        cy: rect.y,
        rx: params.r,
        ry: params.r,
        fill: 'transparent',
        stroke: 'currentColor',
        strokeWidth: 1,
      };
    },
  });

/** 宽松 paramsSchema，用于验证精确 Definition schema 的返回值直接进入 callback */
const looseShape = (): ShapeDefinition =>
  defineShape({
    name: 'loose',
    paramsSchema: object({}).passthrough() as unknown as ZodType<JsonObject>,
    computeCircumscribedGeometry: (hw, hh) => ({ halfWidth: hw, halfHeight: hh }),
    computeBoundaryPoint: (rect: CenteredBox): Position => [rect.x, rect.y],
    resolveAnchor: (rect: CenteredBox, name) => (name === 'center' ? [rect.x, rect.y] : undefined),
    *emit(rect: CenteredBox): Iterable<ScenePrimitive> {
      yield {
        type: 'rect',
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        stroke: 'currentColor',
        strokeWidth: 1,
      };
    },
  });

const scene = (children: IRScene['children']): IRScene => ({ version: 1, type: 'scene', children });

// ─────────────────────────── Happy path（≥3）───────────────────────────

describe('ShapeRefSchema / Node.shape — happy path 解析', () => {
  it('shape_string_form_parses：裸 string 通过 Node.shape union', () => {
    const node = { type: 'node', id: 'A', position: [0, 0], shape: 'rectangle' };

    expect(NodeSchema.parse(node).shape).toBe('rectangle');
  });

  it('shape_nested_object_parses：{type} 与 {type, params} 均解析', () => {
    expect(ShapeRefSchema.parse({ type: 'rectangle' })).toEqual({ type: 'rectangle' });
    expect(
      ShapeRefSchema.parse({
        type: 'sector',
        params: { innerRadius: 20, outerRadius: 60, startAngle: 0, endAngle: 90 },
      }),
    ).toEqual({ type: 'sector', params: { innerRadius: 20, outerRadius: 60, startAngle: 0, endAngle: 90 } });
  });

  it('ShapeValueSchema 接受字符串与结构化引用并拒绝额外字段', () => {
    expect(ShapeValueSchema.parse('circle')).toBe('circle');
    expect(ShapeValueSchema.parse({ type: 'polygon', params: { sides: 5 } })).toEqual({
      type: 'polygon',
      params: { sides: 5 },
    });
    expect(ShapeValueSchema.safeParse({ type: 'circle', extra: true }).success).toBe(false);
  });

  it('nested shape 经 Node.shape union 解析', () => {
    const node = { type: 'node', id: 'A', position: [0, 0], shape: { type: 'ring', params: { r: 30 } } };

    expect(NodeSchema.parse(node).shape).toEqual({ type: 'ring', params: { r: 30 } });
  });

  it('defineShape_typed_erased_roundtrip：defineShape<{r:number}> 注册 → registry 取出 → params 经双护栏喂 boundaryPoint', () => {
    const def = ringShape();

    // 注册表存的是擦除形态，paramsSchema 仍可 parse
    const parsed = def.paramsSchema.parse({ r: 30 });

    expect(parsed).toEqual({ r: 30 });

    const ir = scene([{ type: 'node', id: 'A', position: [0, 0], shape: { type: 'ring', params: { r: 30 } } }]);
    const compiled = compileTestResult(ir, { shapes: [{ ...def, name: 'ring' }] }).scene;

    expect(findByType(compiled.primitives, 'ellipse')).toBeDefined();
  });
});

// ─────────────────────────── 边界（≥2）───────────────────────────

describe('ShapeRefSchema / shape 桥接 — 边界', () => {
  it('no_params_empty_object：{type:"rectangle"}（无 params）经 strictObject({}) 通过、行为同裸 string', () => {
    const stringIr = scene([{ type: 'node', id: 'A', position: [0, 0], shape: 'rectangle' }]);
    const nestedIr = scene([{ type: 'node', id: 'A', position: [0, 0], shape: { type: 'rectangle' } }]);
    const stringScene = compileTestResult(stringIr).scene;
    const nestedScene = compileTestResult(nestedIr).scene;

    expect(findByType(nestedScene.primitives, 'rect')).toEqual(findByType(stringScene.primitives, 'rect'));
  });

  it('string_equals_nested："rectangle" 与 {type:"rectangle"} 编译产物逐字段相等', () => {
    const stringScene = compileTestResult(
      scene([{ type: 'node', id: 'A', position: [0, 0], shape: 'rectangle', text: 'X' }]),
    ).scene;
    const nestedScene = compileTestResult(
      scene([{ type: 'node', id: 'A', position: [0, 0], shape: { type: 'rectangle' }, text: 'X' }]),
    ).scene;

    expect(nestedScene.primitives).toEqual(stringScene.primitives);
  });
});

// ─────────────────────────── 错误路径（≥2）───────────────────────────

describe('shape 错误路径', () => {
  it('unregistered_type_throws：{type:"nope"} 编译期 throw', () => {
    const ir = scene([{ type: 'node', id: 'A', position: [0, 0], shape: { type: 'nope' } }]);

    expect(() => compileTestResult(ir).scene).toThrow();
  });

  it('params_schema_violation_rejected：paramsSchema 要 r:number，给 {r:"a"} → 第一道 parse reject', () => {
    const ir = scene([{ type: 'node', id: 'A', position: [0, 0], shape: { type: 'ring', params: { r: 'a' } } }]);

    expect(() => compileTestResult(ir, { shapes: [{ ...ringShape(), name: 'ring' }] }).scene).toThrow();
  });

  it('definition_schema_result_reaches_callback：宽松 paramsSchema 放过 undefined 后不再执行通用 JSON 复核', () => {
    const dirtyParams: JsonObject = {};
    (dirtyParams as Record<string, unknown>).v = undefined;
    const ir = scene([{ type: 'node', id: 'A', position: [0, 0], shape: { type: 'loose', params: dirtyParams } }]);

    expect(() => compileTestResult(ir, { shapes: [{ ...looseShape(), name: 'loose' }] }).scene).not.toThrow();
  });

  it('strict_params_reject_extra_field：无参形状给 {params:{foo:1}} → strictObject reject', () => {
    const ir = scene([{ type: 'node', id: 'A', position: [0, 0], shape: { type: 'rectangle', params: { foo: 1 } } }]);

    expect(() => compileTestResult(ir).scene).toThrow();
  });

  it('schema 拒绝既非字符串也非对象的 shape:42', () => {
    const node = { type: 'node', id: 'A', position: [0, 0], shape: 42 };

    expect(NodeSchema.safeParse(node).success).toBe(false);
  });

  it('ShapeRefSchema 拒绝空 type 字符串', () => {
    expect(ShapeRefSchema.safeParse({ type: '' }).success).toBe(false);
  });
});

// ─────────────────────────── 交互（≥2）───────────────────────────

describe('shape × Node 变换 / bbox 交互', () => {
  it('nested_shape_with_rotate：{type:"rectangle"} + rotate:30 → 仍编译出 rect', () => {
    const ir = scene([
      { type: 'node', id: 'A', position: [0, 0], shape: { type: 'rectangle' }, rotate: 30, text: 'X' },
    ]);
    const compiled = compileTestResult(ir).scene;

    expect(findByType(compiled.primitives, 'rect') ?? findByType(compiled.primitives, 'group')).toBeDefined();
  });

  it('nested_shape_with_scale：带 scale 的 Node × nested shape → 尺寸协同（与无 scale 不同）', () => {
    const base = compileTestResult(
      scene([{ type: 'node', id: 'A', position: [0, 0], shape: { type: 'ring', params: { r: 30 } } }]),
      { shapes: [{ ...ringShape(), name: 'ring' }] },
    ).scene;
    const scaled = compileTestResult(
      scene([{ type: 'node', id: 'A', position: [0, 0], shape: { type: 'ring', params: { r: 30 } }, scale: 2 }]),
      { shapes: [{ ...ringShape(), name: 'ring' }] },
    ).scene;

    expect(findByType(scaled.primitives, 'ellipse')).not.toEqual(findByType(base.primitives, 'ellipse'));
  });

  it('circumscribe_aabb_drives_bbox：参数化形状 circumscribe 返回的 AABB 驱动 layout bbox', () => {
    const small = compileTestResult(
      scene([{ type: 'node', id: 'A', position: [0, 0], shape: { type: 'ring', params: { r: 10 } } }]),
      { shapes: [{ ...ringShape(), name: 'ring' }] },
    ).scene;
    const large = compileTestResult(
      scene([{ type: 'node', id: 'A', position: [0, 0], shape: { type: 'ring', params: { r: 100 } } }]),
      { shapes: [{ ...ringShape(), name: 'ring' }] },
    ).scene;

    // r 越大 → circumscribe 返回的 AABB 越大 → layout bbox 越大（compile.ts 只累积 layout.rect 四角）
    expect(large.layout.width).toBeGreaterThan(small.layout.width);
  });

  it('roundtrip_self_describing：含 nested shape 的 IR → JSON → parse → 等价（params 全在 IR）', () => {
    const node = {
      type: 'node',
      id: 'wedge',
      position: [0, 0],
      shape: { type: 'sector', params: { innerRadius: 20, outerRadius: 60, startAngle: 0, endAngle: 90 } },
    };
    const parsed = NodeSchema.parse(node);
    const roundTripped = NodeSchema.parse(JSON.parse(JSON.stringify(parsed)));

    expect(roundTripped).toEqual(parsed);
    expect(roundTripped.shape).toEqual({
      type: 'sector',
      params: { innerRadius: 20, outerRadius: 60, startAngle: 0, endAngle: 90 },
    });
  });

  it('ShapeRefSchema round-trip：{type, params} → JSON → parse 等价', () => {
    const ref = { type: 'ring', params: { r: 30, label: 'x', nested: { a: [1, 2, null] } } };
    const parsed = ShapeRefSchema.parse(ref);

    expect(ShapeRefSchema.parse(JSON.parse(JSON.stringify(parsed)))).toEqual(parsed);
  });
});

it('缩放扩展收到解析后的参数且输出不再经源 Schema 转换', () => {
  const ring = defineShape({
    ...ringShape(),
    paramsSchema: strictObject({ r: string().transform(Number) }),
    scaleParams: (p, sx) => ({ r: p.r * sx }),
  });
  const result = compileTestResult(scene([{ type: 'node', scale: 2, shape: { type: 'ring', params: { r: '3' } } }]), {
    shapes: [ring],
  });
  expect(findByType(result.scene.primitives, 'ellipse')?.rx).toBe(6);
});
