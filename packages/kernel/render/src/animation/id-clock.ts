/** 单个 id 的虚拟时钟态 */
type IdEntry = {
  /** 有效时刻 = `globalTime - offset`；restart 把 offset 设为当前 globalTime，使有效时刻归零 */
  offset: number;
  /** 暂停时定格的有效时刻；null 表示未暂停 */
  pausedAt: number | null;
  /** 是否播放该 id 的非自动播（manual / visible / onEvent）track */
  active: boolean;
  /** true 时该 id 渲染 base 静止态，跳过全部 track */
  stopped: boolean;
};

/** 按元素 ID 维护的虚拟时钟登记表 */
export type IdClockRegistry = {
  /** 获取指定 ID 的有效播放时刻（暂停时返回暂停时刻，否则返回相对播放起点的已流逝时间；未登记时返回 `globalTime`） */
  timeFor: (id: string | undefined, globalTime: number) => number;
  /** 判断是否应播放该 ID 的非自动播轨道（调用 `play` 或 `restart` 后为 `true`） */
  isActive: (id: string | undefined) => boolean;
  /** 判断该 ID 是否处于停止状态（停止时跳过全部轨道、渲染静态原貌） */
  isStopped: (id: string | undefined) => boolean;
  /** 判断是否至少有一个 ID 正在驱动非自动播轨道 */
  hasActive: () => boolean;
  /** 开始或继续播放：清除暂停状态并激活非自动播轨道 */
  play: (id: string, globalTime: number) => void;
  /** 暂停播放：定格在当前有效时刻 */
  pause: (id: string, globalTime: number) => void;
  /** 从头重播：有效时刻归零并激活 */
  restart: (id: string, globalTime: number) => void;
  /** 停止播放：恢复静态原貌 */
  stop: (id: string) => void;
  /** 跳到有效时刻 timeMs */
  seek: (id: string, timeMs: number, globalTime: number) => void;
  /** public id 改名时迁移既有虚拟时钟态 */
  rekey: (from: string, to: string) => void;
  /** 保留激活/暂停语义并把该 id 时间轴归零 */
  restartTimeline: (id: string, globalTime: number) => void;
  /** occurrence 移除后释放该 id 的虚拟时钟态 */
  remove: (id: string) => void;
  /** 捕获当前全部虚拟时钟态，供 renderer transaction rollback */
  capture: () => ReadonlyArray<readonly [string, Readonly<IdEntry>]>;
  /** 恢复先前捕获的虚拟时钟态 */
  restore: (snapshot: ReadonlyArray<readonly [string, Readonly<IdEntry>]>) => void;
};

/** 创建按 id 的虚拟时钟登记表 */
export const createIdClockRegistry = (): IdClockRegistry => {
  const clockEntries = new Map<string, IdEntry>();

  const getOrCreateClockEntry = (id: string): IdEntry => {
    let entry = clockEntries.get(id);
    if (!entry) {
      entry = { offset: 0, pausedAt: null, active: false, stopped: false };
      clockEntries.set(id, entry);
    }

    return entry;
  };

  return {
    timeFor: (id, globalTime) => {
      if (id === undefined) return globalTime;

      const entry = clockEntries.get(id);
      if (!entry) return globalTime;

      return entry.pausedAt ?? globalTime - entry.offset;
    },
    isActive: id => (id === undefined ? false : (clockEntries.get(id)?.active ?? false)),
    isStopped: id => (id === undefined ? false : (clockEntries.get(id)?.stopped ?? false)),
    hasActive: () => {
      for (const entry of clockEntries.values()) {
        if (entry.active && !entry.stopped) return true;
      }
      return false;
    },
    play: (id, globalTime) => {
      const entry = getOrCreateClockEntry(id);
      if (entry.pausedAt !== null) {
        entry.offset = globalTime - entry.pausedAt;
        entry.pausedAt = null;
      }

      entry.active = true;
      entry.stopped = false;
    },
    pause: (id, globalTime) => {
      const entry = getOrCreateClockEntry(id);
      if (entry.pausedAt === null) entry.pausedAt = globalTime - entry.offset;
      entry.stopped = false;
    },
    restart: (id, globalTime) => {
      const entry = getOrCreateClockEntry(id);
      entry.offset = globalTime;
      entry.pausedAt = null;
      entry.active = true;
      entry.stopped = false;
    },
    stop: id => {
      const entry = getOrCreateClockEntry(id);
      entry.stopped = true;
      entry.active = false;
      entry.pausedAt = null;
    },
    seek: (id, timeMs, globalTime) => {
      const entry = getOrCreateClockEntry(id);
      entry.stopped = false;
      entry.active = true;
      if (entry.pausedAt !== null) entry.pausedAt = timeMs;
      else entry.offset = globalTime - timeMs;
    },
    rekey: (from, to) => {
      if (from === to) return;

      const entry = clockEntries.get(from);
      clockEntries.delete(from);
      if (entry !== undefined) clockEntries.set(to, entry);
    },
    restartTimeline: (id, globalTime) => {
      const entry = getOrCreateClockEntry(id);
      entry.offset = globalTime;
      if (entry.pausedAt !== null) entry.pausedAt = 0;
      entry.stopped = false;
    },
    remove: id => {
      clockEntries.delete(id);
    },
    capture: () => Object.freeze(Array.from(clockEntries, ([id, entry]) => [id, Object.freeze({ ...entry })] as const)),
    restore: snapshot => {
      clockEntries.clear();
      for (const [id, entry] of snapshot) clockEntries.set(id, { ...entry });
    },
  };
};
