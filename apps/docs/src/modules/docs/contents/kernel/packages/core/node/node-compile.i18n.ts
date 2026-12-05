import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** Node 编译求值 Block 流程图的多语言文本 */
export const nodeCompileI18n: Record<
  Lang,
  {
    canonDesc: string;
    ctxDesc: string;
    prepDesc: string;
    cnDesc: string;
    cnBody: ReadonlyArray<FunctionBodyItem<never>>;
    layoutDesc: string;
    layoutBody: ReadonlyArray<FunctionBodyItem<never>>;
    emitDesc: string;
    emitBody: ReadonlyArray<FunctionBodyItem<never>>;
    outDesc: string;
  }
> = {
  zh: {
    canonDesc: '已完成缩放折入的节点配置',
    ctxDesc: '测量、定位、资源与诊断能力',
    prepDesc: '调用方注入的可复用切片',
    cnDesc: '编排布局、绘制与切片跳过',
    cnBody: [
      { id: 'nc-layout', label: 'layoutNode', value: '命中 overall 跳过；否则补算布局切片' },
      { id: 'nc-emit', label: 'emitNode', value: '命中 overall 跳过；否则补算图元与边界' },
      { label: 'alignmentGuidesOfNode', value: '提取父布局可读的对齐引导线' },
    ],
    layoutDesc: '按片补算布局并产出三层盒与标签位置',
    layoutBody: [
      { label: 'measureNodeBody', value: '正文折行与形状宽度反馈' },
      { label: 'measure / placeNodeLabel', value: '测量并按锚点计算标签相对偏移' },
      { label: 'evaluatePosition / placeNode', value: '求三层盒并处理 anchor 对齐平移' },
    ],
    emitDesc: '按片补算图元并汇总视框边界',
    emitBody: [
      { label: 'emitNodeShapePrimitives', value: '生成外框图元并登记绘制资源' },
      { label: 'emitCompiledNodeText / Label', value: '输出正文、公式与附属标签图元' },
      { label: 'emitNodeOutput', value: '按需打包 group 并汇总外框与标签边界' },
    ],
    outDesc: '完整结果与可供复用的分片产物',
  },
  en: {
    canonDesc: 'Normalized node with folded scale',
    ctxDesc: 'Measure, position, paint & warn context',
    prepDesc: 'Caller-supplied reusable slices',
    cnDesc: 'Orchestrate layout, emit & slice skipping',
    cnBody: [
      { id: 'nc-layout', label: 'layoutNode', value: 'Skip on overall hit; else layout slices' },
      { id: 'nc-emit', label: 'emitNode', value: 'Skip on overall hit; else emit & bounds' },
      { label: 'alignmentGuidesOfNode', value: 'Extract alignment guides for parent' },
    ],
    layoutDesc: 'Compute missing layout slices, boxes & labels',
    layoutBody: [
      { label: 'measureNodeBody', value: 'Text wrapping & shape width feedback' },
      { label: 'measure / placeNodeLabel', value: 'Measure & compute relative label offsets' },
      { label: 'evaluatePosition / placeNode', value: 'Solve boxes & apply anchor shift' },
    ],
    emitDesc: 'Emit missing primitives & collect bounds',
    emitBody: [
      { label: 'emitNodeShapePrimitives', value: 'Emit frame primitives & register paints' },
      { label: 'emitCompiledNodeText / Label', value: 'Emit body text, TeX & label primitives' },
      { label: 'emitNodeOutput', value: 'Group if rotated/textual & collect bounds' },
    ],
    outDesc: 'Full output plus reusable slice artifacts',
  },
};
