import {
  AppWindow,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode,
  PanelRight,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { FC } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib';
import { HighlightCode } from '@/modules/docs/components/highlight-code';
import { buildBlobUrl, buildRawUrl } from '@/modules/docs/lib';
import type { ResolvedSourceViewerMode, SourceViewerMode } from '@/modules/docs/store';
import { useRightPanelStore } from '@/modules/docs/store';

import type { SourceLinkItem } from './types';

const sourceCodeCache = new Map<string, string>();

const getSourceLanguage = (path: string): string => {
  const extension = path.split('.').at(-1)?.toLowerCase();
  if (extension === 'ts' || extension === 'tsx' || extension === 'json') return extension;
  if (extension === 'sh' || extension === 'bash') return 'bash';

  return 'text';
};

const sourcePanelIconButtonClassName = cn(
  buttonVariants({ variant: 'ghost', size: 'icon' }),
  'size-7 cursor-pointer rounded-sm',
);

const MODE_OPTIONS: ReadonlyArray<SourceViewerMode> = ['auto', 'drawer', 'dialog'];

const renderModeIcon = (mode: SourceViewerMode) => {
  if (mode === 'drawer') return <PanelRight className="size-4" />;
  if (mode === 'dialog') return <AppWindow className="size-4" />;

  return <Sparkles className="size-4" />;
};

export type SourcePanelProps = {
  /** 当前查看的源码入口 */
  source: SourceLinkItem;
  /** 推荐模式在当前视口下解析出的实际容器形态 */
  recommendedMode?: ResolvedSourceViewerMode;
};

/** 源码查看器（支持抽屉、弹窗与推荐三种显示模式） */
export const SourcePanel: FC<SourcePanelProps> = props => {
  const { source, recommendedMode = 'drawer' } = props;
  const { t } = useTranslation();
  const close = useRightPanelStore(state => state.close);
  const sourceMode = useRightPanelStore(state => state.sourceMode);
  const setSourceMode = useRightPanelStore(state => state.setSourceMode);
  let rawUrl = buildRawUrl(source.path);
  if (__DEV__) {
    rawUrl = `/__docs-source?path=${encodeURIComponent(source.path)}`;
  }
  const blobUrl = buildBlobUrl(source.path);
  const [code, setCode] = useState<string | undefined>(() => sourceCodeCache.get(rawUrl));
  const [failed, setFailed] = useState(false);
  const [showLineHighlight, setShowLineHighlight] = useState(true);
  const [retryNonce, setRetryNonce] = useState(0);
  const sourceContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void fetch(rawUrl, { signal: controller.signal })
      .then(response => {
        if (!response.ok) return Promise.reject();
        return response.text();
      })
      .then(nextCode => {
        if (active) {
          sourceCodeCache.set(rawUrl, nextCode);
          setCode(nextCode);
        }
      })
      .catch(() => {
        if (active && sourceCodeCache.get(rawUrl) === undefined) setFailed(true);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [rawUrl, retryNonce]);

  useEffect(() => {
    if (code === undefined || source.startLine === undefined) return;

    const container = sourceContentRef.current;
    const target = container?.querySelector<HTMLElement>(`[data-source-line="${source.startLine}"]`);
    if (!container || !target) return;

    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    container.scrollTop += targetRect.top - containerRect.top - (container.clientHeight - targetRect.height) / 2;
  }, [code, source.startLine]);

  const recommendedLabel = t(recommendedMode === 'drawer' ? 'sourceViewer.modeDrawer' : 'sourceViewer.modeDialog');
  const getModeLabel = (mode: SourceViewerMode): string => {
    if (mode === 'auto') return t('sourceViewer.modeAutoWithResolved', { mode: recommendedLabel });
    if (mode === 'drawer') return t('sourceViewer.modeDrawer');

    return t('sourceViewer.modeDialog');
  };

  return (
    <aside className="flex h-full min-w-0 flex-col" data-source-panel>
      <header className="flex min-h-14 shrink-0 items-center gap-2 border-b border-border px-3 py-2">
        <FileCode className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{source.label}</span>
          <span className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">{source.path}</span>
        </div>
        <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger
              className={sourcePanelIconButtonClassName}
              data-source-line-highlight-toggle
              onClick={() => setShowLineHighlight(value => !value)}
              aria-label={t(showLineHighlight ? 'sourceViewer.hideLineHighlight' : 'sourceViewer.showLineHighlight')}
            >
              {showLineHighlight ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            </TooltipTrigger>
            <TooltipContent>
              {t(showLineHighlight ? 'sourceViewer.hideLineHighlight' : 'sourceViewer.showLineHighlight')}
            </TooltipContent>
          </Tooltip>
          <DropdownMenu modal={false}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex">
                  <DropdownMenuTrigger
                    className={sourcePanelIconButtonClassName}
                    data-source-mode-trigger
                    aria-label={t('sourceViewer.displayMode')}
                  >
                    {renderModeIcon(sourceMode)}
                  </DropdownMenuTrigger>
                </span>
              </TooltipTrigger>
              <TooltipContent>{t('sourceViewer.displayMode')}</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" className="min-w-36">
              {MODE_OPTIONS.map(mode => (
                <DropdownMenuItem
                  key={mode}
                  data-source-mode-option={mode}
                  className="cursor-pointer justify-between"
                  onSelect={() => setSourceMode(mode)}
                >
                  <span className="flex items-center gap-2">
                    {renderModeIcon(mode)}
                    <span>{getModeLabel(mode)}</span>
                  </span>
                  {sourceMode === mode ? <Check className="size-3.5 text-foreground" /> : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <a
                href={blobUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('sourceViewer.openOnGithub')}
                className={sourcePanelIconButtonClassName}
              >
                <ExternalLink className="size-4" />
              </a>
            </TooltipTrigger>
            <TooltipContent>{t('sourceViewer.openOnGithub')}</TooltipContent>
          </Tooltip>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 cursor-pointer rounded-sm"
            onClick={close}
            aria-label={t('sourceViewer.close')}
          >
            <X className="size-4" />
          </Button>
        </TooltipProvider>
      </header>
      <div ref={sourceContentRef} className="min-h-0 flex-1 overflow-auto bg-background">
        {code === undefined && !failed ? (
          <p className="p-4 text-sm text-muted-foreground">{t('sourceViewer.loading')}</p>
        ) : null}
        {failed ? (
          <div className="flex flex-col items-start gap-3 p-4 text-sm text-muted-foreground">
            <p>{t('sourceViewer.loadFailed')}</p>
            <Button
              variant="secondary"
              size="sm"
              className="cursor-pointer gap-1.5"
              data-source-retry
              onClick={() => {
                sourceCodeCache.delete(rawUrl);
                setFailed(false);
                setRetryNonce(value => value + 1);
              }}
            >
              <RotateCcw className="size-3.5" />
              {t('sourceViewer.retry')}
            </Button>
          </div>
        ) : null}
        {code !== undefined ? (
          <HighlightCode
            lang={getSourceLanguage(source.path)}
            code={code}
            showLineNumbers
            lineNumberStart={1}
            activeLineRange={
              !showLineHighlight || source.startLine === undefined
                ? undefined
                : { start: source.startLine, end: source.endLine ?? source.startLine }
            }
          />
        ) : null}
      </div>
    </aside>
  );
};
