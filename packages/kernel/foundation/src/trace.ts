/** 单次执行阶段的确定性工作量统计记录 */
export type PerformanceTraceRecord = Readonly<{
  /** 产生该记录的模块或子系统标识 */
  owner: string;
  /** 被观测的执行阶段名称 */
  phase: string;
  /** 工作量计数单位（如节点、路径或图元） */
  unit: string;
  /** 阶段的完成状态（如命中缓存、增量更新或全量重建） */
  outcome: string;
  /** 本阶段访问的对象实例数 */
  visited: number;
  /** 本阶段复用的对象实例数 */
  reused: number;
  /** 本阶段发生变更的对象实例数 */
  changed: number;
}>;

/**
 * 接收性能统计记录的同步回调
 * @description 同步调用，不应阻塞；回调抛出的异常由调用方隔离
 * @param record 单次执行阶段的工作量统计记录
 */
export type PerformanceTraceSink = (record: PerformanceTraceRecord) => void;
