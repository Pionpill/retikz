/** 单次成功提交的内部预热队列；任务只保存稳定输入，不持有编译工作区 */
export class DeferredPreparation {
  private readonly tasks: Array<() => void> = [];
  private timer?: ReturnType<typeof setTimeout>;

  /** 收集本次挂载的准备操作，但不在候选期间调度 */
  enqueue(prepare: () => void): void {
    this.tasks.push(prepare);
  }

  /** 发布后开始分片准备，给后续宿主任务让出执行机会 */
  start(): void {
    if (!this.tasks.length) return;
    this.timer = setTimeout(() => {
      this.timer = undefined;
      const deadline = performance.now() + 4;
      do {
        const prepare = this.tasks.pop();
        if (!prepare) break;
        try {
          prepare();
        } catch {
          // 可选预热不发布错误或半成品；真正读取时仍按同步调用语义重试
        }
      } while (performance.now() < deadline);
      this.start();
    }, 0);
    unrefTimer(this.timer);
  }

  /** 当前提交被替换或释放时丢弃剩余操作 */
  cancel(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.tasks.length = 0;
  }
}

/** 浏览器定时器只返回数字；Node 的可选准备不能延长进程生命周期 */
const unrefTimer = (timer: number | ReturnType<typeof setTimeout>): void => {
  if (typeof timer !== 'number') timer.unref();
};
