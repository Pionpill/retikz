import type { GroupPrimitive, Scene, ScenePrimitive } from '@retikz/core';
import { SCENE_ROOT_IDENTITY } from '@retikz/reconciler';
import type { SceneBinding, SceneCommit, SceneIdentity, SceneOccurrence } from '@retikz/reconciler';

import { RetikzRenderError, RetikzRenderErrorCode } from '../error';

/** Runtime participant 消费的完整 Scene 与 identity topology */
export type SceneRuntimeSnapshot = Readonly<{
  /** snapshot 所属 session revision */
  revision: number;
  /** 按只读契约消费的完整 Scene */
  scene: Scene;
  /** 不对应 Scene primitive 的 document root identity */
  root: SceneIdentity;
  /** 与 Scene primitive occurrences 严格双射的 topology */
  topology: ReadonlyArray<SceneOccurrence>;
}>;

/** 一个已布局的出现位置；旧帧与新帧共享未变化的节点 */
type FrameNode = Readonly<{ binding: SceneBinding; primitive: ScenePrimitive; children: ReadonlyArray<FrameNode> }>;

type Location = { node: FrameNode; parent: string };

const keyOf = (identity: SceneIdentity) => JSON.stringify(identity.path);

const rootKey = keyOf(SCENE_ROOT_IDENTITY);

const invalid = (message: string): never => {
  throw new RetikzRenderError(RetikzRenderErrorCode.RuntimeScenePatchInvalid, message);
};

const groupWithChildren = (
  own: Omit<GroupPrimitive, 'children'>,
  children: ReadonlyArray<FrameNode>,
): GroupPrimitive => {
  let primitives: Array<ScenePrimitive> | undefined;
  return {
    ...own,
    get children() {
      return (primitives ??= children.map(node => node.primitive));
    },
  };
};

const applySceneRootFields = (
  scene: Scene,
  root: NonNullable<Extract<SceneCommit, { kind: 'patch' }>['root']>,
): Scene => {
  const { layout, resources, animations } = root;
  if (layout === undefined && resources === undefined && animations === undefined) return scene;

  return {
    ...scene,
    ...(layout === undefined ? {} : { layout }),
    ...(resources === undefined ? {} : { resources }),
    ...(animations === undefined ? {} : { animations }),
  };
};

/** 只在消费完整拓扑时展开保留树，快照不引用先前版本或事务 */
const makeSnapshot = (roots: ReadonlyArray<FrameNode>, scene: Scene, revision: number): SceneRuntimeSnapshot => {
  let topology: ReadonlyArray<SceneOccurrence> | undefined;

  return {
    revision,
    scene,
    root: SCENE_ROOT_IDENTITY,
    get topology() {
      if (topology) return topology;

      const result: Array<SceneOccurrence> = [];
      const visit = (
        items: ReadonlyArray<FrameNode>,
        parent: SceneIdentity,
        prefix: ReadonlyArray<string | number>,
      ) => {
        items.forEach((node, index) => {
          const primitivePath = [...prefix, index];
          result.push({
            ...node.binding,
            parent,
            primitivePath,
            ...(node.primitive.id === undefined ? {} : { publicId: node.primitive.id }),
          });
          if (node.children.length) visit(node.children, node.binding.identity, [...primitivePath, 'children']);
        });
      };
      visit(roots, SCENE_ROOT_IDENTITY, ['primitives']);

      return (topology = result);
    },
  };
};

/** 同批结构变化只建立一次兄弟链，顺序在准备完毕后一次性投影 */
class FrameSiblingOrder {
  private readonly links = new Map<string, { previous?: string; next?: string }>();
  private first?: string;
  private last?: string;

  constructor(children: ReadonlyArray<FrameNode>) {
    for (const node of children) this.insert(keyOf(node.binding.identity));
  }

  remove(key: string) {
    const link = this.links.get(key) ?? invalid('Missing sibling');
    if (link.previous) this.links.get(link.previous)!.next = link.next;
    else this.first = link.next;
    if (link.next) this.links.get(link.next)!.previous = link.previous;
    else this.last = link.previous;
    this.links.delete(key);
  }

  insert(key: string, before?: string) {
    const anchor = before === undefined ? undefined : (this.links.get(before) ?? invalid('Invalid sibling anchor'));
    const previous = anchor ? anchor.previous : this.last;
    this.links.set(key, { previous, next: before });
    if (previous) this.links.get(previous)!.next = key;
    else this.first = key;
    if (anchor) anchor.previous = key;
    else this.last = key;
  }

  *keys() {
    for (let key = this.first; key !== undefined; key = this.links.get(key)!.next) yield key;
  }
}

/** 图元是否可能从引用的填充、描边或内嵌箭头读取动画 */
export const usesPaintContent = (primitive: ScenePrimitive): boolean => {
  if (primitive.type === 'text' || primitive.type === 'group') return false;
  return (
    (typeof primitive.fill === 'object' && primitive.fill.kind === 'resourceRef') ||
    (typeof primitive.stroke === 'object' && primitive.stroke.kind === 'resourceRef') ||
    (primitive.type === 'path' && (primitive.arrowStart !== undefined || primitive.arrowEnd !== undefined))
  );
};

/** 保留绘制树和寻址索引。准备仅写入局部覆盖表，提交或回滚才切换已发布的索引 */
export class RenderSceneFrame {
  private locations = new Map<string, Location>();

  private paintUsers = new Set<string>();

  private roots: ReadonlyArray<FrameNode> = [];

  private current?: SceneRuntimeSnapshot;

  /** 仅返回已提交状态 */
  get snapshot() {
    return this.current;
  }

  /** 后端销毁时释放画面；lease 交接不调用此方法 */
  clear() {
    this.locations.clear();
    this.paintUsers.clear();
    this.roots = [];
    this.current = undefined;
  }

  /** 将权威消息准备为可读取的下一帧；完整拓扑仅在消费者读取时展开 */
  prepare(message: SceneCommit) {
    const previous = this.current;
    const oldRoots = this.roots;
    const oldIndex = this.locations;
    const oldPaintUsers = this.paintUsers;
    const full = message.kind === 'snapshot';

    if (
      !Number.isSafeInteger(message.revision) ||
      message.revision < 0 ||
      (previous && message.revision !== previous.revision + 1) ||
      (!full && (!previous || previous.revision !== message.baseRevision))
    ) {
      throw new RetikzRenderError({ code: RetikzRenderErrorCode.RuntimeScenePatchRevisionMismatch, cause: message });
    }

    const index = full ? new Map<string, Location>() : oldIndex;
    const paintUsers = full ? new Set<string>() : oldPaintUsers;
    const edits = new Map<string, Location | undefined>();
    const undo = new Map<string, Location | undefined>();
    const orders = new Map<string, FrameSiblingOrder>();
    const dirty = new Set<string>();
    let roots = full ? ([] as ReadonlyArray<FrameNode>) : oldRoots;
    let scene = full ? message.scene : previous!.scene;

    const get = (key: string) => (edits.has(key) ? edits.get(key) : index.get(key));
    const requireLocation = (key: string) => get(key) ?? invalid('Scene patch target is absent');

    const bind = (
      primitives: ReadonlyArray<ScenePrimitive>,
      identities: ReadonlyArray<SceneBinding>,
      parent: string,
    ): Array<FrameNode> => {
      let cursor = 0;
      const visit = (primitive: ScenePrimitive, parentKey: string): FrameNode => {
        if (cursor >= identities.length) return invalid('Missing scene binding');
        const binding = identities[cursor++];
        const key = keyOf(binding.identity);
        if (key === rootKey || get(key)) invalid('Duplicate scene identity');

        const node: FrameNode = {
          binding,
          primitive,
          children: primitive.type === 'group' ? primitive.children.map(child => visit(child, key)) : [],
        };
        if (get(key)) invalid('Duplicate descendant identity');
        edits.set(key, { node, parent: parentKey });
        return node;
      };

      const result = primitives.map(primitive => visit(primitive, parent));
      if (cursor !== identities.length) invalid('Excess scene bindings');
      return result;
    };

    const childrenOf = (key: string): ReadonlyArray<FrameNode> => {
      if (key === rootKey) return roots;
      const { node } = requireLocation(key);
      if (node.primitive.type !== 'group') invalid('Scene parent must be a group');
      return node.children;
    };

    const dirtyAncestors = (start: string) => {
      for (let key = start; !dirty.has(key); key = requireLocation(key).parent) {
        dirty.add(key);
        if (key === rootKey) break;
      }
    };

    const orderOf = (key: string) => {
      let order = orders.get(key);
      if (!order) orders.set(key, (order = new FrameSiblingOrder(childrenOf(key))));
      return order;
    };

    const keysOf = (key: string): Iterable<string> =>
      orders.get(key)?.keys() ?? childrenOf(key).map(node => keyOf(node.binding.identity));

    const detach = (key: string) => {
      const location = requireLocation(key);
      orderOf(location.parent).remove(key);
      dirtyAncestors(location.parent);
      return location.node;
    };

    const insert = (node: FrameNode, parent: string, before?: SceneIdentity) => {
      const key = keyOf(node.binding.identity);
      orderOf(parent).insert(key, before && keyOf(before));
      edits.set(key, { node, parent });
      dirtyAncestors(parent);
    };

    const forgetSubtree = (nodeKey: string) => {
      const location = requireLocation(nodeKey);
      if (location.node.primitive.type === 'group') {
        for (const child of keysOf(nodeKey)) forgetSubtree(child);
      }
      orders.delete(nodeKey);
      dirty.delete(nodeKey);
      edits.set(nodeKey, undefined);
    };

    if (full) {
      roots = bind(scene.primitives, message.identities, rootKey);
    } else {
      if (message.root) scene = applySceneRootFields(scene, message.root);

      for (const patch of message.patches) {
        switch (patch.kind) {
          case 'insert': {
            const parent = keyOf(patch.parent);
            const [node] = bind([patch.subtree.primitive], patch.subtree.identities, parent);
            insert(node, parent, patch.before);
            break;
          }
          case 'remove': {
            const key = keyOf(patch.identity);
            requireLocation(key);
            detach(key);
            forgetSubtree(key);
            break;
          }
          case 'move': {
            const key = keyOf(patch.identity);
            const { node } = requireLocation(key);
            const destination = keyOf(patch.parent);
            for (let ancestor = destination; ancestor !== rootKey; ancestor = requireLocation(ancestor).parent) {
              if (ancestor === key) invalid('Cannot move a group into its own subtree');
            }
            detach(key);
            insert(node, destination, patch.before);
            break;
          }
          case 'update': {
            const key = keyOf(patch.identity);
            const { node, parent } = requireLocation(key);
            if (node.primitive.type !== patch.primitive.type) invalid('Cannot change primitive type in place');
            const primitive: ScenePrimitive =
              patch.primitive.type === 'group' ? groupWithChildren(patch.primitive, node.children) : patch.primitive;
            edits.set(key, {
              node: { ...node, binding: { identity: patch.identity, semanticOwner: patch.semanticOwner }, primitive },
              parent,
            });
            dirtyAncestors(parent);
            break;
          }
        }
      }
    }

    if (dirty.has(rootKey)) {
      const project = (key: string): FrameNode => {
        const location = requireLocation(key);
        if (!dirty.has(key)) return location.node;
        if (location.node.primitive.type !== 'group') return invalid('Non-group has changed child order');

        const children = Array.from(keysOf(key), project);
        const node = { ...location.node, children, primitive: groupWithChildren(location.node.primitive, children) };
        edits.set(key, { node, parent: location.parent });
        return node;
      };
      roots = Array.from(keysOf(rootKey), project);
    }

    if (!full && roots !== oldRoots) {
      const { layout, resources, animations } = scene;
      let items: Array<ScenePrimitive> | undefined;
      scene = {
        layout,
        resources,
        animations,
        get primitives() {
          return (items ??= roots.map(node => node.primitive));
        },
      };
    }

    const snapshot = makeSnapshot(roots, scene, message.revision);
    let committed = false;

    return {
      snapshot,
      visitChanges: (
        visit: (identity: SceneIdentity, before?: ScenePrimitive, after?: ScenePrimitive) => void,
        includePaintUsers = false,
      ) => {
        if (includePaintUsers) {
          for (const key of oldPaintUsers) {
            if (edits.has(key)) continue;
            const node = oldIndex.get(key)!.node;
            visit(node.binding.identity, node.primitive, node.primitive);
          }
        }

        for (const [key, location] of edits) {
          const old = oldIndex.get(key);
          const binding = location?.node.binding ?? old?.node.binding;
          if (binding) visit(binding.identity, old?.node.primitive, location?.node.primitive);
        }
      },
      rootOf: (identity: SceneIdentity) => {
        let location = requireLocation(keyOf(identity));
        while (location.parent !== rootKey) location = requireLocation(location.parent);
        return location.node;
      },
      commit: () => {
        for (const [key, location] of edits) {
          if (!full) undo.set(key, index.get(key));
          if (location && usesPaintContent(location.node.primitive)) paintUsers.add(key);
          else paintUsers.delete(key);
          if (location) index.set(key, location);
          else index.delete(key);
        }

        this.paintUsers = paintUsers;
        this.locations = index;
        this.roots = roots;
        this.current = snapshot;
        committed = true;
      },
      rollback: () => {
        if (!committed) return;

        for (const [key, location] of undo) {
          if (location && usesPaintContent(location.node.primitive)) paintUsers.add(key);
          else paintUsers.delete(key);
          if (location) index.set(key, location);
          else index.delete(key);
        }

        this.paintUsers = oldPaintUsers;
        this.locations = oldIndex;
        this.roots = oldRoots;
        this.current = previous;
        committed = false;
      },
    };
  }
}
