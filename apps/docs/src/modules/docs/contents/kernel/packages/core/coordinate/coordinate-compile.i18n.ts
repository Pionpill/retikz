import type { Lang } from '@/i18n';

/** Coordinate 编译求值 Block 流程图的多语言文本 */
export const coordinateCompileI18n: Record<
  Lang,
  {
    canonDesc: string;
    ctxDesc: string;
    ccDesc: string;
    ccBody: ReadonlyArray<string>;
    ccBodyFootnote: string;
    compiledDesc: string;
  }
> = {
  zh: {
    canonDesc: '静态默认值已补齐的坐标配置',
    ctxDesc: '引用查询与双空间转换上下文',
    ccDesc: '求值局部位置并处理引用缺失',
    ccBody: [
      'between → evaluateBetweenWorld → toLocal',
      'direction / polar / offset → 查引用并局部求值',
      '[x, y] → 直接作为 localPoint',
      'result === null → 抛 LayoutProbeRecoverableError',
    ],
    ccBodyFootnote: '注: 双空间求值逻辑源自 evaluatePosition',
    compiledDesc: '当前 Scope 局部坐标结果',
  },
  en: {
    canonDesc: 'Normalized coordinate config',
    ctxDesc: 'Reference lookup & dual-space context',
    ccDesc: 'Evaluate local point & guard refs',
    ccBody: [
      'between → evaluateBetweenWorld → toLocal',
      'direction / polar / offset → lookup & eval locally',
      '[x, y] → use directly as localPoint',
      'result === null → throw LayoutProbeRecoverableError',
    ],
    ccBodyFootnote: 'Note: dual-space evaluation from evaluatePosition',
    compiledDesc: 'Scope-local coordinate result',
  },
};
