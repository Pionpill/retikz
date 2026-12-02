import type { IRChild, ScenePrimitive } from '@retikz/core';
import type { PropertyPath } from '@retikz/foundation';
import { formatPropertyPath, readPropertyPath } from '@retikz/foundation';

import { createExecutionInvariantError } from '../runtime';
import { createOwnerPathResolver } from './identity';
import type {
  CompileSceneProvenance,
  CompileNamespaceKey,
  CompileOwnerKey,
  CompileProvenanceEmission,
  CompileProvenanceOwner,
  CompileProvenanceSnapshot,
} from './types';

/** Weave 内部捕获单个基础元素，不经包根导出 */
export const captureLeafProvenance = Symbol('captureLeafProvenance');

/** 输出提交器仅对确需重新绑定的图元查询局部发射记录 */
export const readOutputEmission = Symbol('readOutputEmission');
/** 仅提交会话关联生成槽位；未要求公开来源时直接保留局部发射 */
export const sceneOutputCapture = Symbol('sceneOutputCapture');

/** 生成项只有显式同父 key 或同一份保留声明才能跨版本匹配 */
export type GeneratedSceneSlot = {
  key?: string;
  declaration: object;
  children?: (index: number) => GeneratedSceneSlot | undefined;
};
const generatedSlots = new WeakMap<CompileOwnerKey, string | object>();
const declarationKeys = new WeakMap<object, object>();
export const bindGeneratedSceneChildren = Symbol('bindGeneratedSceneChildren');

/** 未能证明关联时使用本次来源自身，不把同一位置冒认为同一实体 */
export const generatedSceneSlot = (owner: CompileOwnerKey): string | object => generatedSlots.get(owner) ?? owner;

const primitiveOrigins = new WeakMap<ScenePrimitive, ScenePrimitive>();
/** 物化副本沿用被借用图元的身份线索，而非依靠同类图元在数组中的位置 */
export const emittedPrimitiveOrigin = (primitive: ScenePrimitive) => primitiveOrigins.get(primitive) ?? primitive;

/** 收集单次编译的来源事实，不判断跨次身份或绑定 revision */
export class CompileProvenanceTracker {
  [sceneOutputCapture]?: { capture?: (primitives: ReadonlyArray<ScenePrimitive>) => void };

  private readonly childSlots = new WeakMap<CompileOwnerKey, NonNullable<GeneratedSceneSlot['children']>>();

  /** 文档根身份 */
  readonly root = Object.freeze({}) as CompileOwnerKey;

  /** 按实体键存储来源事实，最终图元路径由 capture 生成 */
  private readonly ownerMap = new Map<CompileOwnerKey, Omit<CompileProvenanceOwner, 'emissions'>>();

  /** 图元对象对应的来源记录，capture 时补全最终路径 */
  private readonly primitiveRecordMap = new WeakMap<
    ScenePrimitive,
    Readonly<{ owner: CompileOwnerKey; role: string; ordinal: number }>
  >();

  /** 同次收集内各实体按发射角色递增的序号 */
  private readonly ordinalMap = new Map<CompileOwnerKey, Map<string, number>>();

  constructor(
    /** 本次来源根所在的作用域身份 */
    readonly rootNamespace: CompileNamespaceKey = Object.freeze({}) as CompileNamespaceKey,
  ) {
    this.ownerMap.set(this.root, { kind: 'root', index: 0, generated: false, namespace: rootNamespace });
  }

  [bindGeneratedSceneChildren](owner: CompileOwnerKey, select: NonNullable<GeneratedSceneSlot['children']>) {
    this.childSlots.set(owner, select);
  }

  [readOutputEmission](primitive: ScenePrimitive):
    | {
        emission: Readonly<{ owner: CompileOwnerKey; role: string; ordinal: number }>;
        owners: ReadonlyMap<CompileOwnerKey, Omit<CompileProvenanceOwner, 'emissions'>>;
        repeated: boolean;
      }
    | undefined {
    const emission = this.primitiveRecordMap.get(primitive);
    return (
      emission && {
        emission,
        owners: this.ownerMap,
        repeated: (this.ordinalMap.get(emission.owner)?.get(emission.role) ?? 0) > 1,
      }
    );
  }

  /** 为重复使用同一对象的 provider 分离实际图元 occurrence */
  materializePrimitives(primitives: ReadonlyArray<ScenePrimitive>): Array<ScenePrimitive> {
    const clonePrimitive = (primitive: ScenePrimitive): ScenePrimitive => {
      const clone =
        primitive.type === 'group'
          ? { ...primitive, children: primitive.children.map(clonePrimitive) }
          : { ...primitive };
      primitiveOrigins.set(clone, emittedPrimitiveOrigin(primitive));
      return clone;
    };
    return primitives.map(clonePrimitive);
  }

  /** 记录实体产生的图元树，不覆盖已登记的后代来源 */
  recordPrimitives(primitives: ReadonlyArray<ScenePrimitive>, owner: CompileOwnerKey, role: string): void {
    const visit = (primitive: ScenePrimitive): void => {
      if (!this.primitiveRecordMap.has(primitive)) {
        const emissionRole = `${role}:${primitive.type}`;
        let roleOrdinalMap = this.ordinalMap.get(owner);
        if (roleOrdinalMap === undefined) {
          roleOrdinalMap = new Map();
          this.ordinalMap.set(owner, roleOrdinalMap);
        }
        const ordinal = roleOrdinalMap.get(emissionRole) ?? 0;
        roleOrdinalMap.set(emissionRole, ordinal + 1);
        this.primitiveRecordMap.set(primitive, { owner, role: emissionRole, ordinal });
      }
      if (primitive.type === 'group') primitive.children.forEach(visit);
    };
    primitives.forEach(visit);
  }

  /** 将选中试算的来源挂到当前实体，图元必须与试算快照保持同构且尚未添加外层包装 */
  importProvenance(
    provenance: CompileProvenanceSnapshot,
    primitives: ReadonlyArray<ScenePrimitive>,
    parent: CompileOwnerKey,
    index: number,
    targetNamespace: CompileNamespaceKey,
    includeRootEmissions = false,
  ): void {
    /** 仅在此次导入中映射实体键；试算根由提交位置的父实体替代 */
    const ownerKeyMap = new Map<CompileOwnerKey, CompileOwnerKey>([[provenance.root, parent]]);
    /** 试算根命名空间接入当前空间，其余局部空间每次导入独立分配 */
    const namespaceKeyMap = new Map<CompileNamespaceKey, CompileNamespaceKey>([
      [provenance.ownerMap.get(provenance.root)!.namespace, targetNamespace],
    ]);
    if (includeRootEmissions) {
      for (const emission of provenance.ownerMap.get(provenance.root)!.emissions) {
        const primitive = readPropertyPath({ primitives }, emission.primitivePath) as ScenePrimitive;
        this.primitiveRecordMap.set(primitive, { owner: parent, role: emission.role, ordinal: emission.ordinal });
        let ordinals = this.ordinalMap.get(parent);
        if (ordinals === undefined) this.ordinalMap.set(parent, (ordinals = new Map()));
        ordinals.set(emission.role, Math.max(ordinals.get(emission.role) ?? 0, emission.ordinal + 1));
      }
    }
    for (const key of provenance.ownerMap.keys()) {
      if (key !== provenance.root) ownerKeyMap.set(key, Object.freeze({}) as CompileOwnerKey);
    }

    for (const [sourceKey, sourceOwner] of provenance.ownerMap) {
      if (sourceKey === provenance.root) continue;
      let namespace = namespaceKeyMap.get(sourceOwner.namespace);
      if (namespace === undefined) {
        namespace = Object.freeze({}) as CompileNamespaceKey;
        namespaceKeyMap.set(sourceOwner.namespace, namespace);
      }
      const ownerKey = ownerKeyMap.get(sourceKey)!;
      generatedSlots.set(ownerKey, generatedSceneSlot(sourceKey));
      const { emissions, ...owner } = sourceOwner;
      const { parent: sourceOwnerParent, index: sourceOwnerIndex } = owner;
      this.ownerMap.set(ownerKey, {
        ...owner,
        parent: ownerKeyMap.get(sourceOwnerParent!)!,
        namespace,
        index: sourceOwnerParent === provenance.root && !includeRootEmissions ? index : sourceOwnerIndex,
        generated: true,
      });

      for (const emission of emissions) {
        // 重放实例与 capture 时的图元树同构，路径可直接复用
        const primitive = readPropertyPath({ primitives }, emission.primitivePath) as ScenePrimitive | undefined;
        if (primitive === undefined)
          throw createExecutionInvariantError(
            `Missing replay primitive at ${formatPropertyPath(emission.primitivePath)}`,
          );
        this.primitiveRecordMap.set(primitive, { owner: ownerKey, role: emission.role, ordinal: emission.ordinal });
        let roleOrdinalMap = this.ordinalMap.get(ownerKey);
        if (roleOrdinalMap === undefined) {
          roleOrdinalMap = new Map();
          this.ordinalMap.set(ownerKey, roleOrdinalMap);
        }
        roleOrdinalMap.set(emission.role, Math.max(roleOrdinalMap.get(emission.role) ?? 0, emission.ordinal + 1));
      }
    }
  }

  /** 按最终 Scene 位置生成独立快照，后续收集不修改已交付结果 */
  capture(primitives: ReadonlyArray<ScenePrimitive>): CompileProvenanceSnapshot {
    return this.captureOwners(primitives, this.root, this.ownerMap);
  }

  /** 在完整 Scene 分组排序后确定身份与父子位置，不为局部试算或缓存生成身份 */
  captureScene(primitives: ReadonlyArray<ScenePrimitive>): CompileSceneProvenance {
    const occurrences: Array<CompileSceneProvenance['occurrences'][number]> = [];
    const ownerPathOf = createOwnerPathResolver(this.ownerMap);
    const provenance = this.captureOwners(
      primitives,
      this.root,
      this.ownerMap,
      (owner, emission, primitive, parentIndex) => {
        const index = occurrences.length;
        occurrences.push(
          Object.freeze({
            ownerPath: ownerPathOf(owner),
            emission,
            ...(parentIndex === undefined ? {} : { parentIndex }),
            ...(primitive.id === undefined ? {} : { publicId: primitive.id }),
          }),
        );
        return index;
      },
    );
    return Object.freeze({ ...provenance, occurrences: Object.freeze(occurrences) });
  }

  /** ⚡基础元素不会创建子来源；只快照自身，避免为每份叶子贡献复制整张来源表 */
  [captureLeafProvenance](
    primitives: ReadonlyArray<ScenePrimitive>,
    owner: CompileOwnerKey,
  ): CompileProvenanceSnapshot {
    return this.captureOwners(primitives, owner, [[owner, this.ownerMap.get(owner)!]]);
  }

  /** 记录单次输入出现的来源，重复 IR 引用仍分配独立键 */
  createOwner(
    child: IRChild,
    index: number,
    parent: CompileOwnerKey,
    generated: boolean,
    namespace: CompileNamespaceKey,
  ): CompileOwnerKey {
    const key = Object.freeze({}) as CompileOwnerKey;
    if (generated) {
      const slot = this.childSlots.get(parent)?.(index);
      if (slot) {
        let identity: string | object | undefined = slot.key ?? declarationKeys.get(slot.declaration);
        if (identity === undefined) declarationKeys.set(slot.declaration, (identity = {}));
        generatedSlots.set(key, identity);
        if (slot.children) this.childSlots.set(key, slot.children);
      }
    }
    const id =
      !('namespace' in child) && 'id' in child && child.id !== undefined && child.id.length > 0 ? child.id : undefined;
    this.ownerMap.set(
      key,
      Object.freeze({
        parent,
        kind: 'namespace' in child ? `composite:${child.namespace}:${child.type}` : child.type,
        index,
        generated,
        namespace,
        ...(id === undefined ? {} : { id }),
      }),
    );
    return key;
  }

  /** 为选定范围登记图元的局部路径，保留没有图元的来源 */
  private captureOwners(
    primitives: ReadonlyArray<ScenePrimitive>,
    root: CompileOwnerKey,
    owners: Iterable<readonly [CompileOwnerKey, Omit<CompileProvenanceOwner, 'emissions'>]>,
    recordOccurrence?: (
      owner: CompileOwnerKey,
      emission: CompileProvenanceEmission,
      primitive: ScenePrimitive,
      parentIndex?: number,
    ) => number,
  ): CompileProvenanceSnapshot {
    /** 当前快照按来源聚合图元，保留没有发射图元的实体 */
    const ownerMap = new Map<
      CompileOwnerKey,
      Omit<CompileProvenanceOwner, 'emissions'> & { emissions: Array<CompileProvenanceEmission> }
    >();
    for (const [key, owner] of owners) ownerMap.set(key, { ...owner, emissions: [] });

    const visit = (items: ReadonlyArray<ScenePrimitive>, prefix: PropertyPath, parentIndex?: number): void => {
      items.forEach((primitive, index) => {
        const primitivePath = Object.freeze([...prefix, index]);
        const record = this.primitiveRecordMap.get(primitive);
        if (record === undefined)
          throw createExecutionInvariantError(`Missing compile provenance at ${formatPropertyPath(primitivePath)}`);
        const owner = ownerMap.get(record.owner);
        if (owner === undefined) throw createExecutionInvariantError('Missing compile provenance owner');
        const emission = Object.freeze({ primitivePath, role: record.role, ordinal: record.ordinal });
        owner.emissions.push(emission);
        const occurrenceIndex = recordOccurrence?.(record.owner, emission, primitive, parentIndex);
        if (primitive.type === 'group') visit(primitive.children, [...primitivePath, 'children'], occurrenceIndex);
      });
    };
    visit(primitives, ['primitives']);
    for (const owner of ownerMap.values()) {
      Object.freeze(owner.emissions);
      Object.freeze(owner);
    }

    return Object.freeze({ root, ownerMap });
  }
}
