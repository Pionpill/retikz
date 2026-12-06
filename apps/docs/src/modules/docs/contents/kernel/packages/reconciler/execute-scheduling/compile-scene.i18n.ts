import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** 全量编译主入口 Block 契约图的多语言文本 */
export const compileSceneI18n: Record<
  Lang,
  {
    irDesc: string;
    rtDesc: string;
    fnDesc: string;
    fnBody: ReadonlyArray<FunctionBodyItem<never>>;
    execDesc: string;
    execBody: ReadonlyArray<FunctionBodyItem<never>>;
    finDesc: string;
    finBody: ReadonlyArray<FunctionBodyItem<never>>;
    outDesc: string;
  }
> = {
  zh: {
    irDesc: '根声明、可选 viewBox 与根动画',
    rtDesc: '本次执行的共享配置与可变工作状态',
    fnDesc: '非增量整图编译与快照收尾入口',
    fnBody: [
      { id: 'cs-exec', label: 'CompileElementExecutor', value: '遍历根子项，完成路径回填与 zIndex 排序' },
      { id: 'cs-fin', label: 'finalizeSceneCompilation', value: '汇总资源、计算视口边界并按需捕获来源' },
    ],
    execDesc: '按声明序访问并延后回填路径',
    execBody: [
      { label: 'compileRootChildren', value: '路径占位入队，节点/坐标/Scope 顺序求值' },
      { label: 'finishDrawing', value: '回填待处理路径并按 zIndex 稳定排序' },
    ],
    finDesc: '合并子树绘制贡献为最终快照',
    finBody: [
      { label: 'resources / animations', value: '取出画笔/裁剪表并解析根动画' },
      { label: 'layout / provenance', value: '按 viewBox 或可见边界定视口并按需捕获来源' },
    ],
    outDesc: '交付给会话与渲染器的冻结快照',
  },
  en: {
    irDesc: 'Root children, optional viewBox & root tracks',
    rtDesc: 'Shared config and mutable per-run state',
    fnDesc: 'Full non-incremental scene compile entry',
    fnBody: [
      { id: 'cs-exec', label: 'CompileElementExecutor', value: 'Walk root children, backfill paths & z-sort' },
      { id: 'cs-fin', label: 'finalizeSceneCompilation', value: 'Bundle resources, layout & optional provenance' },
    ],
    execDesc: 'Traverse in order and defer path emission',
    execBody: [
      { label: 'compileRootChildren', value: 'Reserve path slots; evaluate nodes/coords/scopes' },
      { label: 'finishDrawing', value: 'Flush pending paths & stable-sort by zIndex' },
    ],
    finDesc: 'Assemble subtree output into final snapshot',
    finBody: [
      { label: 'resources / animations', value: 'Extract paint/clip tables & resolve root tracks' },
      { label: 'layout / provenance', value: 'Compute viewport bounds & optional provenance' },
    ],
    outDesc: 'Frozen snapshot returned to session & renderer',
  },
};
