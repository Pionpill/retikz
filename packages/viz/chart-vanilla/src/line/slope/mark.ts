import type { IRSlopeMark } from '@retikz/chart/line';

/**
 * 创建坡度图作者侧图元对象（自动填充 `kind: 'slope'`）
 * @param input 可选的覆盖开关、字段映射覆盖与样式属性，默认为空对象
 * @returns 完整的 `IRSlopeMark` 对象
 */
export const slopeMark = (input: Omit<IRSlopeMark, 'kind'> = {}): IRSlopeMark => ({ ...input, kind: 'slope' });
