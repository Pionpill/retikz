import type { FC } from 'react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { useAiChatStore } from '@/modules/docs/ai-chat/useAiChatStore';
import type { ResolvedSourceViewerMode } from '@/modules/docs/store';
import { useRightPanelStore } from '@/modules/docs/store';

import { Header } from './header';

const AiChatPanel = lazy(() => import('@/modules/docs/ai-chat/AiChatPanel').then(m => ({ default: m.AiChatPanel })));
const SourcePanel = lazy(() =>
  import('@/modules/docs/source-viewer/SourcePanel').then(m => ({ default: m.SourcePanel })),
);

const MIN_AI_PX = 320;

const MAX_AI_PX = 800;

const DEFAULT_AI_PX = 384;

const DESKTOP_BREAKPOINT = 1024;

/** 三栏文档全开（220 + 1000 + 220 = 1440）加上默认抽屉宽度（384），保证抽屉展开不挤压正文。 */
const SOURCE_DRAWER_BREAKPOINT = 1824;

const useViewportWidth = (): number => {
  const [vw, setVw] = useState(() => (typeof window === 'undefined' ? 1280 : window.innerWidth));
  useEffect(() => {
    const handler = () => setVw(window.innerWidth);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  return vw;
};

/** 根布局：主内容 + AI / 源码面板。 */
export const AppLayout: FC = () => {
  const { t } = useTranslation();
  const panel = useRightPanelStore(s => s.panel);
  const sourceMode = useRightPanelStore(s => s.sourceMode);
  const close = useRightPanelStore(s => s.close);
  const isGenerating = useAiChatStore(s => s.isGenerating);
  const vw = useViewportWidth();
  const isDesktop = vw >= DESKTOP_BREAKPOINT;

  const recommendedSourceMode: ResolvedSourceViewerMode = !isDesktop
    ? 'drawer'
    : vw >= SOURCE_DRAWER_BREAKPOINT
      ? 'drawer'
      : 'dialog';
  const resolvedSourceMode: ResolvedSourceViewerMode = sourceMode === 'auto' ? recommendedSourceMode : sourceMode;

  const isSource = panel.kind === 'source';
  const isAi = panel.kind === 'ai';
  const rightPanelOpenDesktop = (isAi && isDesktop) || (isSource && isDesktop && resolvedSourceMode === 'drawer');
  const rightPanelOpenMobile = (isAi && !isDesktop) || (isSource && !isDesktop && resolvedSourceMode === 'drawer');
  const sourceDialogOpen = isSource && resolvedSourceMode === 'dialog';

  const toPercent = (px: number): number => Math.min(95, (px / vw) * 100);

  return (
    <>
      <div className="flex min-h-screen min-w-0 flex-col">
        <Header />
        <ResizablePanelGroup
          direction="horizontal"
          autoSaveId="docs-view"
          className="min-h-[calc(100dvh-3.5rem)] flex-1 overflow-x-clip! overflow-y-visible!"
        >
          <ResizablePanel order={1} className="overflow-x-clip! overflow-y-visible! min-w-0!">
            <Outlet />
          </ResizablePanel>
          {rightPanelOpenDesktop && (
            <>
              <ResizableHandle />
              <ResizablePanel
                order={2}
                defaultSize={toPercent(DEFAULT_AI_PX)}
                minSize={toPercent(MIN_AI_PX)}
                maxSize={toPercent(MAX_AI_PX)}
                className="overflow-x-clip! overflow-y-visible! min-w-0!"
              >
                <div className="sticky top-14 h-[calc(100dvh-3.5rem)] min-w-0 max-w-full">
                  <Suspense fallback={null}>
                    {panel.kind === 'ai' ? (
                      <AiChatPanel />
                    ) : (
                      <SourcePanel
                        key={panel.source.path}
                        source={panel.source}
                        recommendedMode={recommendedSourceMode}
                      />
                    )}
                  </Suspense>
                </div>
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
      </div>
      <Dialog
        open={sourceDialogOpen}
        onOpenChange={open => {
          if (!open) close();
        }}
      >
        <DialogContent
          showCloseButton={false}
          data-source-dialog
          onOpenAutoFocus={e => e.preventDefault()}
          className="flex h-[85dvh] w-[calc(100%-1.5rem)] max-w-4xl flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl"
        >
          <DialogTitle className="sr-only">{t('sourceViewer.title')}</DialogTitle>
          <DialogDescription className="sr-only">{t('sourceViewer.description')}</DialogDescription>
          <Suspense fallback={null}>
            {panel.kind === 'source' ? (
              <SourcePanel key={panel.source.path} source={panel.source} recommendedMode={recommendedSourceMode} />
            ) : null}
          </Suspense>
        </DialogContent>
      </Dialog>
      {!isDesktop && (
        <Sheet
          open={rightPanelOpenMobile}
          onOpenChange={open => {
            if (!open) close();
          }}
        >
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="h-dvh gap-0 p-0"
            onEscapeKeyDown={e => {
              if (isGenerating) e.preventDefault();
            }}
          >
            <SheetTitle className="sr-only">
              {panel.kind === 'ai' ? t('ai.triggerLabel') : t('sourceViewer.title')}
            </SheetTitle>
            <SheetDescription className="sr-only">
              {panel.kind === 'ai' ? t('ai.triggerHint') : t('sourceViewer.description')}
            </SheetDescription>
            <Suspense fallback={null}>
              {panel.kind === 'ai' ? (
                <AiChatPanel />
              ) : panel.kind === 'source' ? (
                <SourcePanel key={panel.source.path} source={panel.source} recommendedMode={recommendedSourceMode} />
              ) : null}
            </Suspense>
          </SheetContent>
        </Sheet>
      )}
    </>
  );
};
