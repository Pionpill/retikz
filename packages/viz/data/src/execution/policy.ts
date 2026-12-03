import type { IRDataExecution } from '../transform';

/**
 * 按优先级合并执行策略中的 `mode` 与 `external` 字段，全部继承后再补默认 `builtin` 模式
 * @description 优先级从高到低为：单条声明配置 > 宿主根配置 > 执行器默认配置
 * @param defaults 执行器默认配置；省略时无该层覆盖
 * @param root 宿主根级执行配置，优先于 `defaults`
 * @param declaration 单条变换声明的执行配置，优先于 `root`
 * @returns 合并后的执行配置，`mode` 最终缺省为 `'builtin'`
 */
export const resolveDataExecution = (
  defaults?: IRDataExecution,
  root?: IRDataExecution,
  declaration?: IRDataExecution,
): Required<Pick<IRDataExecution, 'mode'>> & Pick<IRDataExecution, 'external'> => ({
  mode: declaration?.mode ?? root?.mode ?? defaults?.mode ?? 'builtin',
  external: declaration?.external ?? root?.external ?? defaults?.external,
});
