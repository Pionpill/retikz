import type { IRLineMark } from '@retikz/chart/line';

/**
 * 创建折线图作者侧图元对象（自动填充 `kind: 'line'`）
 * @param input 可选的覆盖开关、字段映射覆盖与样式属性，默认为空对象
 * @returns 完整的 `IRLineMark` 对象
 */
export const lineMark = (input: Omit<IRLineMark, 'kind'> = {}): IRLineMark => ({ ...input, kind: 'line' });
