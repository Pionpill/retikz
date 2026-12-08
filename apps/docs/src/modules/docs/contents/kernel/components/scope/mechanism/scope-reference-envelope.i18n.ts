import type { Lang } from '@/i18n';

export const scopeReferenceEnvelopeI18n = {
  zh: {
    nodes: {
      layouts: ['汇总子树布局', '不含 Path 走线'],
      envelope: ['计算最终包络', '几何汇总 + 变换'],
      check: ['核对占位身份', '检查父 frame 条目'],
      placeholder: ['原占位条目', '进入子树前登记'],
      resolved: ['回填原占位', 'replaceGeometry'],
      preserve: ['保留子节点', '不覆盖同名条目'],
    },
    edges: { unchanged: '未被替换', replaced: '已被替换' },
  },
  en: {
    nodes: {
      layouts: ['Collect child layouts', 'Paths excluded'],
      envelope: ['Compute envelope', 'Bounds + transforms'],
      check: ['Check placeholder', 'Inspect parent frame'],
      placeholder: ['Initial placeholder', 'Registered on entry'],
      resolved: ['Update placeholder', 'replaceGeometry'],
      preserve: ['Keep child entry', 'Do not overwrite'],
    },
    edges: { unchanged: 'Unchanged', replaced: 'Replaced' },
  },
} satisfies Record<
  Lang,
  {
    nodes: Record<
      'layouts' | 'envelope' | 'check' | 'placeholder' | 'resolved' | 'preserve',
      readonly [string, string]
    >;
    edges: Record<'unchanged' | 'replaced', string>;
  }
>;
