import type { BenchmarkBudget, BenchmarkScenario } from '../../../../scripts/benchmarks/types';
import {
  isSceneLifecycle,
  sceneBatchBudget,
  sceneFrameBudget,
  sceneLifecycleBudget,
} from '../../_benchmarks/scene-scales';

/** 按实际操作分配消费预算，不能把所有第二帧都视作增量交互 */
export const resolveVanillaBudget = ({
  id,
  dimensions,
}: Pick<BenchmarkScenario, 'id' | 'dimensions'>): BenchmarkBudget | undefined => {
  if (isSceneLifecycle(id)) return sceneLifecycleBudget(id);
  const group = dimensions?.[0];
  const operation = id.split(' > ').at(-1)?.split('/')[0];
  const primaryCount = () => {
    const count = Number.parseInt(dimensions?.at(-1) ?? '', 10);
    if (!(count > 0)) throw new Error('缺少预算规模：' + id);
    return count;
  };
  const completeFrame =
    group === '全量编译（SSR 字符串）' ||
    group === '增量编译（浏览器初始帧）' ||
    group === '增量编译（无宿主初始帧）' ||
    ((group === '增量更新（batch）' || group === '会话') &&
      ['mount', 'replace', 'equal', 'replace-subscribed'].includes(operation ?? ''));
  if (completeFrame) {
    // 规模以表中首项主体数为准，Scope 的支撑节点与混合图内的边不重复计档
    return sceneFrameBudget(primaryCount());
  }
  if (group === '增量更新（batch）' || group === '会话') {
    if (!['update', 'remove', 'remove-subscribed', 'move-middle'].includes(operation ?? ''))
      throw new Error('未分类的会话或出图操作：' + id);
    return sceneBatchBudget(primaryCount());
  }
  return {
    metric: 'p50',
    kind: 'workload',
    warningMs: 2,
    errorMs: 8,
    rationale: '输入准备与宿主接线只占交互帧的一部分',
  };
};
