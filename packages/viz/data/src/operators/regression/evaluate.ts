import { RetikzDataError } from '../../error';
import type { RegressionModel, RegressionPair } from './contract';

/** 原始因变量空间中的样本内拟合优度 */
export type RegressionScore = Readonly<{
  /** 决定系数；常量响应时未定义 */
  rSquared: number | null;
  /** 同一批观测的均方误差 */
  meanSquaredError: number;
}>;

/** 以补偿求和减少累计舍入误差 */
const compensatedSum = (values: ReadonlyArray<number>): number => {
  let sum = 0;
  let correction = 0;
  for (const value of values) {
    const adjusted = value - correction;
    const next = sum + adjusted;
    correction = next - sum - adjusted;
    sum = next;
  }
  return sum;
};

/**
 * 在原始观测点上评估回归模型的拟合优度，不丢弃观测也不依赖采样曲线
 * @param pairs 原始 `(x, y)` 有限观测点列表，至少需要 2 个点
 * @param model 待评估的回归预测模型
 * @returns 决定系数 `rSquared`（所有 `y` 恒相等时为 `null`）与均方误差 `meanSquaredError`
 * @throws {RetikzDataError} 观测点少于 2 个、模型预测抛错、返回非有限值或指标溢出
 */
export const evaluateRegression = (pairs: ReadonlyArray<RegressionPair>, model: RegressionModel): RegressionScore => {
  if (pairs.length < 2) throw new RetikzDataError('data: regression evaluation requires at least two observations');
  let scale = 0;
  const predictions = pairs.map(pair => {
    let prediction: number;
    try {
      prediction = model.predict(pair.x);
    } catch (cause) {
      if (cause instanceof RetikzDataError) throw cause;
      throw new RetikzDataError('data: regression evaluation failed', { cause });
    }
    if (!Number.isFinite(prediction))
      throw new RetikzDataError('data: regression evaluation produced a non-finite prediction');
    scale = Math.max(scale, Math.abs(pair.y), Math.abs(prediction));
    return prediction;
  });
  if (scale === 0) return { rSquared: null, meanSquaredError: 0 };
  const mean = compensatedSum(pairs.map(pair => pair.y / scale)) / pairs.length;
  const residual = compensatedSum(pairs.map((pair, index) => (pair.y / scale - predictions[index] / scale) ** 2));
  const total = compensatedSum(pairs.map(pair => (pair.y / scale - mean) ** 2));
  const meanSquaredError =
    compensatedSum(pairs.map((pair, index) => (pair.y - predictions[index]) ** 2)) / pairs.length;
  const constant = pairs.every(pair => pair.y === pairs[0].y);
  const rSquared = constant ? null : 1 - residual / total;
  if (!Number.isFinite(meanSquaredError) || (rSquared !== null && !Number.isFinite(rSquared)))
    throw new RetikzDataError('data: regression evaluation produced a non-finite score');
  return { rSquared, meanSquaredError };
};
