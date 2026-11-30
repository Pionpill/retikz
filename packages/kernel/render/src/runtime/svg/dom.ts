import { isWaapiAnimationStyleOwned } from '../../animation/binding';
import type { SvgNode } from '../../svg';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** SVG 原地 commit 的可逆 mutation journal */
export type MutationJournal = Readonly<{
  mutate: (apply: () => void, undo: () => void) => void;
  rollback: () => void;
}>;

/** 创建按执行逆序恢复 DOM mutation 的 journal */
export const createMutationJournal = (): MutationJournal => {
  const undoActions: Array<() => void> = [];
  return Object.freeze({
    mutate: (apply, undo) => {
      undoActions.push(undo);
      apply();
    },
    rollback: () => {
      for (let index = undoActions.length - 1; index >= 0; index -= 1) undoActions[index]();
      undoActions.length = 0;
    },
  });
};

/** 从 SvgNode descriptor 创建尚未接入 身份索引 的 SVG subtree */
export const createSvgElement = (document: Document, node: SvgNode): SVGElement => {
  const element = document.createElementNS(SVG_NAMESPACE, node.tag);

  for (const [key, value] of Object.entries(node.attrs)) {
    if (value !== undefined) element.setAttribute(key, String(value));
  }

  for (const [key, value] of Object.entries(node.style ?? {})) {
    if (value !== undefined && value !== null) element.style.setProperty(key, String(value));
  }

  for (const child of node.children ?? []) {
    element.appendChild(typeof child === 'string' ? document.createTextNode(child) : createSvgElement(document, child));
  }

  return element;
};

/** 对单个 renderer-owned attribute 记录可逆更新 */
const reconcileAttribute = (
  element: SVGElement,
  key: string,
  value: string | undefined,
  journal: MutationJournal,
): void => {
  const previous = element.getAttribute(key);
  if (previous === value || (previous === null && value === undefined)) return;

  journal.mutate(
    () => (value === undefined ? element.removeAttribute(key) : element.setAttribute(key, value)),
    () => (previous === null ? element.removeAttribute(key) : element.setAttribute(key, previous)),
  );
};

/** 对单个 renderer-owned inline style 记录可逆更新 */
const reconcileStyle = (
  element: SVGElement,
  key: string,
  value: string | undefined,
  journal: MutationJournal,
): void => {
  const previous = element.style.getPropertyValue(key);
  if (previous === (value ?? '')) return;

  journal.mutate(
    () => (value === undefined ? element.style.removeProperty(key) : element.style.setProperty(key, value)),
    () => (previous.length === 0 ? element.style.removeProperty(key) : element.style.setProperty(key, previous)),
  );
};

/** 提取 descriptor 在非 identity reconcile 路径使用的稳定候选 key */
const descriptorKey = (node: SvgNode): string | undefined => {
  const publicId = node.attrs['data-retikz-id'];
  if (publicId !== undefined) return `public:${String(publicId)}`;
  return node.attrs.id === undefined ? undefined : `id:${node.attrs.id}`;
};

/** 提取既有 SVG element 在非 identity reconcile 路径使用的稳定候选 key */
const elementKey = (element: Element): string | undefined => {
  const publicId = element.getAttribute('data-retikz-id');
  if (publicId !== null) return `public:${publicId}`;

  const id = element.getAttribute('id');

  return id === null ? undefined : `id:${id}`;
};

/** 在 parent 后缀 children 中定位与 descriptor tag/key 匹配的复用候选 */
export const findElementCandidate = (parent: SVGElement, start: number, node: SvgNode): SVGElement | undefined => {
  const key = descriptorKey(node);
  const children = parent.childNodes;

  for (let index = start; index < children.length; index += 1) {
    const candidate = children[index];
    if (!(candidate instanceof parent.ownerDocument.defaultView!.SVGElement) || candidate.localName !== node.tag)
      continue;
    if (key === undefined ? index === start : elementKey(candidate) === key) return candidate;
  }

  return undefined;
};

/** 把 descriptor 原地 reconcile 到既有元素并记录所有可逆变更 */
export const reconcileElement = (
  element: SVGElement,
  node: SvgNode,
  journal: MutationJournal,
  preserveExternalAttributes: boolean,
  previouslyOwnedAttributes: ReadonlySet<string> = new Set(),
  previouslyOwnedStyles: ReadonlySet<string> = new Set(),
  reconcileChildren = true,
): void => {
  const nextAttributes = new Map(
    Object.entries(node.attrs)
      .filter((entry): entry is [string, string | number] => entry[1] !== undefined)
      .map(([key, value]) => [key, String(value)]),
  );
  if (preserveExternalAttributes) {
    for (const key of previouslyOwnedAttributes) {
      if (!nextAttributes.has(key)) reconcileAttribute(element, key, undefined, journal);
    }
  } else {
    for (const key of element.getAttributeNames()) {
      if (!nextAttributes.has(key) && key !== 'style') reconcileAttribute(element, key, undefined, journal);
    }
  }

  for (const [key, value] of nextAttributes) reconcileAttribute(element, key, value, journal);

  const nextStyle = new Map(
    Object.entries(node.style ?? {})
      .filter((entry): entry is [string, string | number] => entry[1] !== undefined && entry[1] !== null)
      .map(([key, value]) => [key, String(value)]),
  );
  if (preserveExternalAttributes) {
    for (const key of previouslyOwnedStyles) {
      if (!nextStyle.has(key) && !isWaapiAnimationStyleOwned(element, key)) {
        reconcileStyle(element, key, undefined, journal);
      }
    }
  } else {
    for (let index = element.style.length - 1; index >= 0; index -= 1) {
      const key = element.style.item(index);
      if (!nextStyle.has(key) && !isWaapiAnimationStyleOwned(element, key)) {
        reconcileStyle(element, key, undefined, journal);
      }
    }
  }

  for (const [key, value] of nextStyle) reconcileStyle(element, key, value, journal);

  if (!reconcileChildren) return;

  const desiredChildren = node.children ?? [];

  for (let index = 0; index < desiredChildren.length; index += 1) {
    const desired = desiredChildren[index];
    const current: Node | null = index < element.childNodes.length ? element.childNodes[index] : null;
    if (typeof desired === 'string') {
      if (current instanceof element.ownerDocument.defaultView!.Text) {
        if (current.data !== desired) {
          const previous = current.data;
          journal.mutate(
            () => {
              current.data = desired;
            },
            () => {
              current.data = previous;
            },
          );
        }
        continue;
      }

      const text = element.ownerDocument.createTextNode(desired);
      journal.mutate(
        () => element.insertBefore(text, current ?? null),
        () => text.remove(),
      );
      continue;
    }

    const existing = findElementCandidate(element, index, desired);
    const candidate = existing ?? createSvgElement(element.ownerDocument, desired);
    if (existing === undefined) {
      journal.mutate(
        () => element.insertBefore(candidate, current ?? null),
        () => candidate.remove(),
      );
    } else if (candidate !== current) {
      const previousNext = candidate.nextSibling;
      journal.mutate(
        () => element.insertBefore(candidate, current ?? null),
        () => element.insertBefore(candidate, previousNext),
      );
    }

    reconcileElement(candidate, desired, journal, false);
  }

  while (element.childNodes.length > desiredChildren.length) {
    const child = element.childNodes[desiredChildren.length];
    const next = child.nextSibling;
    journal.mutate(
      () => child.remove(),
      () => element.insertBefore(child, next),
    );
  }
};

export const descriptorMatchesElement = (element: SVGElement, node: SvgNode, root: boolean): boolean => {
  if (element.localName !== node.tag) return false;

  for (const [key, value] of Object.entries(node.attrs)) {
    if (value !== undefined && element.getAttribute(key) !== String(value)) return false;
  }

  if (!root) {
    const expectedAttributes = Object.entries(node.attrs).filter(([, value]) => value !== undefined).length;
    const actualAttributes = element.getAttributeNames().filter(key => key !== 'style').length;
    if (expectedAttributes !== actualAttributes) return false;
  }

  const expectedStyles = Object.entries(node.style ?? {}).filter(([, value]) => value !== undefined && value !== null);
  if (expectedStyles.some(([key, value]) => element.style.getPropertyValue(key) !== String(value))) return false;
  if (!root && element.style.length !== expectedStyles.length) return false;

  const children = node.children ?? [];
  const actualChildren = Array.from(element.childNodes);
  if (actualChildren.length !== children.length) return false;

  return children.every((child, index) => {
    const actual = actualChildren[index];
    if (typeof child === 'string') return actual.nodeType === actual.TEXT_NODE && actual.textContent === child;

    return (
      actual instanceof element.ownerDocument.defaultView!.SVGElement && descriptorMatchesElement(actual, child, false)
    );
  });
};

export const descriptorOwnedAttributes = (node: SvgNode): Set<string> =>
  new Set(Object.entries(node.attrs).flatMap(([key, value]) => (value === undefined ? [] : [key])));

export const descriptorOwnedStyles = (node: SvgNode): Set<string> =>
  new Set(
    Object.entries(node.style ?? {}).flatMap(([key, value]) => (value === undefined || value === null ? [] : [key])),
  );
