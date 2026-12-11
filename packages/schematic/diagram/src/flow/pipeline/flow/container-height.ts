import type { CompositeCompileContext } from '@retikz/core';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type { InputFlowLayoutComputation, InputFlowLayoutElement } from '../../contract';
import { measureFlowLayoutElement } from '../../providers';
import type { CanonicalFlowDiagram, CanonicalFlowElement } from '../../resolve';
import { createFlowLayoutExecutionContext } from './layout-placement';

/**
 * 自内向外求解设置了 `containerHeight: 'match-largest'` 的横向线性容器，统一其直接分组高度并将多余垂直空间均分给内部纵向线性容器的间距
 *
 * @param diagram 已解析的规范 Flow 流程图模型
 * @param input 初始测量得到的布局计算输入
 * @param context 当前复合组件编译上下文
 * @returns 写入 `allocatedHeight` 与扩展后间距的新布局计算输入
 * @throws {RetikzDiagramError} `containerHeight` 用于非横向线性容器、包含非分组子项或存在边界排除子项时抛出 `DIAGRAM_FLOW_CONSTRAINT_UNSATISFIABLE`
 */
export const allocateFlowGroupHeights = (
  diagram: CanonicalFlowDiagram,
  input: InputFlowLayoutComputation,
  context: CompositeCompileContext,
): InputFlowLayoutComputation => {
  const placement = createFlowLayoutExecutionContext(context, input);
  // 沿单子项线性容器向下传递目标高度，仅在多子项纵向线性容器处扩展间距
  const distributeHeight = (element: InputFlowLayoutElement, height: number): InputFlowLayoutElement => {
    if (element.kind !== 'layout' || element.placement.kind !== 'linear' || element.placement.excludeFromBounds?.length)
      return element;

    const natural = measureFlowLayoutElement(element, input, placement.placeLayout).height;
    const extra = Math.max(0, height - natural);
    if (extra === 0) return element;

    if (element.elements.length === 1) {
      const child = element.elements[0];
      const childHeight = measureFlowLayoutElement(child, input, placement.placeLayout).height;
      return { ...element, elements: [distributeHeight(child, childHeight + extra)] };
    }
    if (!['down', 'up'].includes(element.placement.direction) || element.elements.length < 2) return element;

    return {
      ...element,
      placement: { ...element.placement, gap: element.placement.gap + extra / (element.elements.length - 1) },
    };
  };

  const visit = (
    elements: ReadonlyArray<InputFlowLayoutElement>,
    sources: ReadonlyArray<CanonicalFlowElement>,
  ): ReadonlyArray<InputFlowLayoutElement> =>
    elements.map((element, index) => {
      const owner = sources[index];
      if (element.kind === 'leaf' || owner.type === 'entity') return element;

      const children = visit(element.elements, owner.elements);
      if (owner.type !== 'layout' || owner.source.kind !== 'linear' || owner.source.containerHeight === undefined)
        return { ...element, elements: children };

      if (
        !['left', 'right'].includes(owner.source.direction) ||
        owner.source.excludeFromBounds?.length ||
        children.some(child => child.kind !== 'group')
      ) {
        throw new RetikzDiagramError({
          code: RetikzDiagramErrorCode.FlowConstraintUnsatisfiable,
          message: `Flow Layout '${owner.id}': containerHeight requires a horizontal linear layout containing only Groups, with all children included in bounds.`,
          details: {
            path: [...owner.path, 'containerHeight'],
            relatedIds: [owner.id, ...children.map(child => child.id)],
          },
        });
      }

      const height = Math.max(
        ...children.map(child => measureFlowLayoutElement(child, input, placement.placeLayout).height),
      );
      return {
        ...element,
        elements: children.map(child => {
          if (child.kind !== 'group') return child;
          const contentHeight = Math.max(0, height - child.contentInsets.top - child.contentInsets.bottom);
          return {
            ...child,
            allocatedHeight: height,
            elements:
              child.elements.length === 1 ? [distributeHeight(child.elements[0], contentHeight)] : child.elements,
          };
        }),
      };
    });

  return { ...input, elements: visit(input.elements, diagram.elements) };
};
