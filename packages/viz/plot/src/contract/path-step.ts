import type { IRPlotPathStep, IRPlotPathStepTarget } from '../schemas';

/**
 * 枚举单个路径步骤消费的位置目标槽
 * @param step 数据绑定路径步骤
 * @returns 由槽位名与对应目标组成的列表；无目标槽的闭合或圆弧简写步骤返回空数组
 */
export const pathStepTargets = (step: IRPlotPathStep): Array<{ role: string; target: IRPlotPathStepTarget }> => {
  switch (step.kind) {
    case 'cycle':
    case 'circlePath':
    case 'ellipsePath':
      return [];
    case 'arc':
      return step.center === undefined ? [] : [{ role: 'center', target: step.center }];
    case 'smooth':
      return step.points.map((target, index) => ({ role: `points.${index}`, target }));
    case 'curve':
      return [
        { role: 'to', target: step.to },
        { role: 'control', target: step.control },
      ];
    case 'cubic':
      return [
        { role: 'to', target: step.to },
        { role: 'control1', target: step.control1 },
        { role: 'control2', target: step.control2 },
      ];
    case 'rectangle':
      return [
        { role: 'from', target: step.from },
        { role: 'to', target: step.to },
      ];
    default:
      return [{ role: 'to', target: step.to }];
  }
};
