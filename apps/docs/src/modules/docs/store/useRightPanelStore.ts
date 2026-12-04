import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { SourceLinkItem } from '@/modules/docs/source-viewer';

/** 右侧共享区域的当前内容。 */
export type RightPanel = { kind: 'none' } | { kind: 'ai' } | { kind: 'source'; source: SourceLinkItem };

/** 源码面板的显示模式：推荐按视口自动切换，或手动固定为抽屉 / 弹窗。 */
export type SourceViewerMode = 'auto' | 'drawer' | 'dialog';

/** 源码面板解析后的实际容器形态。 */
export type ResolvedSourceViewerMode = 'drawer' | 'dialog';

type RightPanelStore = {
  panel: RightPanel;
  sourceMode: SourceViewerMode;
  openAi: () => void;
  openSource: (source: SourceLinkItem) => void;
  setSourceMode: (mode: SourceViewerMode) => void;
  close: () => void;
};

/** Docs 右侧共享面板状态，仅持久化源码显示模式，不保存源码或 AI 会话数据。 */
export const useRightPanelStore = create<RightPanelStore>()(
  persist(
    set => ({
      panel: { kind: 'none' },
      sourceMode: 'auto',
      openAi: () => set({ panel: { kind: 'ai' } }),
      openSource: source => set({ panel: { kind: 'source', source } }),
      setSourceMode: sourceMode => set({ sourceMode }),
      close: () => set({ panel: { kind: 'none' } }),
    }),
    {
      name: 'retikz-right-panel',
      partialize: state => ({ sourceMode: state.sourceMode }),
    },
  ),
);
