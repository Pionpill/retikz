import { FileCode2 } from 'lucide-react';
import type { FC, ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { Lang } from '@/i18n';
import { cn } from '@/lib';
import { useAiChatStore } from '@/modules/docs/ai-chat/useAiChatStore';
import { useComponentPreviewStore, useRightPanelStore } from '@/modules/docs/store';

import { ComponentPreviewDialog } from './ComponentPreviewDialog';
import { ComponentPreviewShowcase } from './ComponentPreviewShowcase';
import { alignClass, sizeClass } from './constants';
import { PreviewWorkspace } from './control-panel';
import { mergePreviewControlSlots } from './controls';
import { usePreviewControlState } from './hooks';
import {
  buildPreviewControlsLockSlot,
  buildPreviewToolSlots,
  buildSimplePreviewToolSlots,
  PreviewToolbarButton,
  usePreviewPanelState,
} from './preview-panel';
import { InlineSourcePanel } from './source-panel/InlineSourcePanel';
import { useSourcePanelState } from './source-panel/useSourcePanelState';
import type {
  AlignKey,
  ComponentPreviewDemoComponent,
  ComponentRenderSource,
  PreviewActionSlot,
  PreviewControlContract,
  PreviewControlsDefinition,
  PreviewControlSlot,
  PreviewControlValues,
  PreviewFigureType,
  PreviewMode,
  PreviewThemeMode,
  PreviewThemeSelection,
  SizeKey,
} from './types';
import { buildAskAiPrompt, findPrecedingHeading, resolvePreviewCodeVisible } from './utils';

export type { ComponentRenderSource } from './types';

export type ComponentPreviewCardProps = {
  /** 向 demo 提供绘图区实际宽高，默认关闭 */
  responsive?: boolean;
  /** 展示布局；default 为完整调试卡，showcase 为演示布局，simple 按图自然高度并仅保留左下精简操作 */
  mode?: PreviewMode;
  /** 更新受控展示布局 */
  onModeChange?: (mode: PreviewMode) => void;
  /** demo 标识，仅用于 Dialog header 显示。 */
  name: string;
  Component: ComponentPreviewDemoComponent;
  /** 当前文档语言。 */
  lang?: Lang;
  /** 代码区视图集合；缺省时整段代码面板与 Dialog 右栏都不渲染。 */
  source?: ComponentRenderSource;
  /** 源码面板首次需要完整视图时通知资源宿主 */
  onSourceRequested?: () => void | Promise<void>;
  /** 根据当前控件状态派生显式源码视图 */
  buildSourceViews?: (values: Readonly<PreviewControlValues>) => Omit<ComponentRenderSource, 'react'>;
  /** React 源码视图默认选中的文件名。 */
  defaultSourceFile?: string;
  /** 渲染区垂直对齐，默认 center。 */
  align?: AlignKey;
  /** 渲染区高度档位，showcase 默认 `xl`，常规模式默认 `md` */
  size?: SizeKey;
  /** 透传给 demo 渲染区父级 div 的 className。 */
  previewClassName?: string;
  /** 是否显示右侧工具栏的 Ask AI 按钮。 */
  showAskAi?: boolean;
  /** 是否显示缩放、下载、渲染器等预览宿主工具栏。 */
  showTools?: boolean;
  /** 是否显示预览区左下角的源码与控制锁定入口。 */
  showBottomStartControls?: boolean;
  /** 是否默认不展示源码区，而由预览区左下角入口展开。 */
  codeInitiallyHidden?: boolean;
  /** 叙述性图示的说明类型。 */
  figureType?: PreviewFigureType;
  /** 当前 demo 的声明式 controls definition */
  controlDefinition?: PreviewControlsDefinition;
  /** 属性面板是否默认打开；缺省时跟随 docs 全局设置 */
  controlPanelDefaultOpen?: boolean;
  /** 属性面板的默认尺寸百分比。桌面端为宽度，窄屏时等比作为高度 */
  controlPanelDefaultSize?: number;
  /** 当前 demo 的完整 controls contract */
  controlContract?: PreviewControlContract;
  /** 是否显示预览上下文栏；缺省时随源码面板可用性决定 */
  showContextBar?: boolean;
  /** 分别针对卡片与弹窗面板 runtime 求值的预览控制定义。 */
  controlSlots?: Array<PreviewControlSlot>;
  /** 分别针对弹窗 runtime 求值的全屏 header 动作定义。 */
  dialogActions?: Array<PreviewActionSlot>;
  /** 是否显示单预览 Theme 切换器。 */
  enableThemeSwitch?: boolean;
  /** 当前预览实际生效的 Theme。 */
  /** 当前单预览 Theme 选择。 */
  themeNameSelection?: PreviewThemeSelection;
  /** 更新当前单预览 Theme 选择。 */
  onThemeChange?: (themeName: PreviewThemeSelection) => void;
  /** 紧跟在卡片正下方的读图或操作说明。 */
  caption?: ReactNode;
};

/** 演示卡核心。 */
export const ComponentPreviewCard: FC<ComponentPreviewCardProps> = props => {
  const {
    responsive = false,
    mode: initialMode = 'default',
    onModeChange,
    name,
    Component,
    lang = 'zh',
    source: initialSource,
    onSourceRequested,
    buildSourceViews,
    defaultSourceFile,
    align = 'center',
    size = initialMode === 'showcase' ? 'xl' : 'md',
    previewClassName,
    showAskAi = true,
    showTools = true,
    showBottomStartControls = true,
    codeInitiallyHidden = initialMode === 'simple',
    figureType,
    controlDefinition,
    controlPanelDefaultOpen,
    controlPanelDefaultSize,
    controlContract,
    showContextBar = initialSource !== undefined,
    controlSlots,
    dialogActions,
    enableThemeSwitch = false,
    themeNameSelection = 'inherit',
    onThemeChange,
    caption,
  } = props;

  const [localMode, setLocalMode] = useState(initialMode);
  const mode = onModeChange ? initialMode : localMode;
  const isSimple = mode === 'simple';

  const toggleMode = () => {
    const nextMode = mode === 'showcase' ? 'default' : 'showcase';
    if (onModeChange) onModeChange(nextMode);
    else setLocalMode(nextMode);
  };

  const [localIsCodeVisible, setLocalIsCodeVisible] = useState<boolean | undefined>(undefined);
  const [localIsExpanded, setLocalIsExpanded] = useState<boolean | undefined>(undefined);
  const [localControlPanelOpen, setLocalControlPanelOpen] = useState<boolean>();
  const [themeMode, setThemeMode] = useState<PreviewThemeMode>(() => useComponentPreviewStore.getState().themeMode);
  const [isMaximized, setIsMaximized] = useState(false);
  const [previewWidth, setPreviewWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const openAi = useRightPanelStore(s => s.openAi);
  const fillAiDraft = useAiChatStore(s => s.fillDraftAndFocus);
  const aiCurrentPage = useAiChatStore(s => s.currentPage);

  const globalHideCode = useComponentPreviewStore(s => s.hideCode);
  const globalIsExpand = useComponentPreviewStore(s => s.isExpand);
  const globalDragEnabled = useComponentPreviewStore(s => s.dragEnabled);
  const globalRendererMode = useComponentPreviewStore(s => s.rendererMode);
  const globalControlPanelDefaultOpen = useComponentPreviewStore(s => s.controlPanelDefaultOpen);
  const globalRangePlaybackDuration = useComponentPreviewStore(s => s.rangePlaybackDuration);

  const resolvedControlDefinition = controlContract?.controls ?? controlDefinition;
  const controlState = usePreviewControlState(
    resolvedControlDefinition,
    controlContract?.canonicalValues,
    globalRangePlaybackDuration,
  );

  const source = useMemo(
    () =>
      initialSource && buildSourceViews
        ? { ...initialSource, ...buildSourceViews(controlState.values) }
        : initialSource,
    [initialSource, buildSourceViews, controlState.values],
  );
  const sourceState = useSourcePanelState(source, defaultSourceFile);
  const hasCode = sourceState.views.length > 0;

  const previewState = usePreviewPanelState({
    controlState,
    rendererMode: globalRendererMode,
    rendererModeOverride: mode !== 'showcase' ? sourceState.activeRendererMode : undefined,
    size,
    dragEnabled: isSimple ? false : globalDragEnabled,
    expanded: isMaximized,
  });

  const isCodeVisible = resolvePreviewCodeVisible(globalHideCode, localIsCodeVisible);
  useEffect(() => {
    if (mode !== 'showcase' && (!codeInitiallyHidden || isCodeVisible || isMaximized)) onSourceRequested?.();
  }, [mode, codeInitiallyHidden, isCodeVisible, isMaximized, onSourceRequested]);
  const isExpanded = localIsExpanded ?? globalIsExpand;
  const controlPanelOpen = localControlPanelOpen ?? controlPanelDefaultOpen ?? globalControlPanelDefaultOpen;

  const handleHideAll = useCallback(() => {
    setLocalIsCodeVisible(false);
    setLocalIsExpanded(false);
    sourceState.setView('react');
  }, [sourceState]);

  const handleAskAi = useCallback(() => {
    const heading = findPrecedingHeading(containerRef.current);
    const promptLang = aiCurrentPage?.lang ?? 'zh';
    const pageTitle = aiCurrentPage?.title ?? '';
    const headingText = (heading?.textContent ?? '').trim();
    const prompt = buildAskAiPrompt(promptLang, pageTitle, headingText, name);
    openAi();
    fillAiDraft(prompt);
  }, [aiCurrentPage, fillAiDraft, name, openAi]);
  const handleShowCode = useCallback(() => setLocalIsCodeVisible(true), []);

  const previewToolSlots =
    showTools && !isSimple
      ? buildPreviewToolSlots({
          compactSizes: mode === 'showcase',
          onToggleMode: toggleMode,
          width: previewWidth,
          onWidthChange: setPreviewWidth,
          lang,
          transform: previewState.transform,
          isTransformed: previewState.isTransformed,
          zoomBy: previewState.zoomBy,
          resetTransform: previewState.resetTransform,
          dragEnabled: previewState.dragEnabled,
          toggleDrag: previewState.toggleDrag,
          onMaximize: () => setIsMaximized(true),
          size: previewState.size,
          onSizeChange: previewState.setSize,
          name,
          rendererMode: previewState.rendererMode,
          rendererModeFixed: previewState.rendererModeFixed,
          toggleRendererMode: previewState.toggleRendererMode,
        })
      : [];

  const resolvedCardControlSlots = isSimple
    ? mergePreviewControlSlots(
        controlSlots,
        buildSimplePreviewToolSlots({
          showCodeButton: showBottomStartControls && hasCode && codeInitiallyHidden && !isCodeVisible,
          onShowCode: handleShowCode,
          figureType,
          lang,
          showTools,
          name,
          rendererMode: previewState.rendererMode,
          onMaximize: () => setIsMaximized(true),
        }),
      )
    : mergePreviewControlSlots(
        controlSlots,
        previewToolSlots,
        showBottomStartControls
          ? [
              buildPreviewControlsLockSlot({
                leading:
                  hasCode && codeInitiallyHidden && !isCodeVisible ? (
                    <PreviewToolbarButton label="Show code" onClick={handleShowCode}>
                      <FileCode2 className="size-3.5" />
                    </PreviewToolbarButton>
                  ) : undefined,
              }),
            ]
          : [],
      );

  return (
    <div ref={containerRef} className="my-6">
      <div
        data-slot="component-preview-frame"
        data-preview-name={name}
        className={cn('overflow-hidden', mode === 'default' && 'rounded-xl border')}
        data-preview-mode={mode}
      >
        {mode === 'showcase' ? (
          <ComponentPreviewShowcase
            width={previewWidth}
            onAskAi={showAskAi ? handleAskAi : undefined}
            Component={Component}
            responsive={responsive}
            lang={lang}
            previewState={previewState}
            sourceState={sourceState}
            onSourceRequested={onSourceRequested}
            definition={resolvedControlDefinition}
            controlContract={controlContract}
            tools={mergePreviewControlSlots(controlSlots, previewToolSlots)}
            themeMode={themeMode}
            onThemeModeChange={setThemeMode}
            enableThemeSwitch={enableThemeSwitch}
            themeNameSelection={themeNameSelection}
            onThemeChange={onThemeChange}
            className={cn(sizeClass[previewState.size], previewClassName)}
          />
        ) : (
          <PreviewWorkspace
            definition={resolvedControlDefinition}
            controlContract={controlContract}
            controlState={controlState}
            showContextBar={!isSimple && showContextBar}
            figureType={figureType}
            themeMode={themeMode}
            onThemeModeChange={setThemeMode}
            controlPanelOpen={controlPanelOpen}
            controlPanelDefaultSize={controlPanelDefaultSize}
            controlDensity="compact"
            onControlPanelOpenChange={setLocalControlPanelOpen}
            workspaceClassName={isSimple ? undefined : sizeClass[previewState.size]}
            enableThemeSwitch={enableThemeSwitch}
            themeNameSelection={themeNameSelection}
            onThemeChange={onThemeChange}
            previewState={previewState}
            Component={Component}
            responsive={responsive}
            lang={lang}
            activeRender={sourceState.activeRender}
            controlSlots={resolvedCardControlSlots}
            previewClassName={cn(
              'flex h-full w-full justify-center overflow-hidden select-none',
              !isSimple && 'p-5',
              alignClass[align],
              previewClassName,
            )}
          />
        )}
        {mode !== 'showcase' && hasCode && (!codeInitiallyHidden || isCodeVisible) ? (
          <InlineSourcePanel
            state={sourceState}
            isCodeVisible={isCodeVisible}
            showAskAi={showAskAi}
            onAskAi={handleAskAi}
            isExpanded={isExpanded}
            onExpandedChange={setLocalIsExpanded}
            onHideSource={handleHideAll}
            onShowCode={handleShowCode}
            className={isSimple ? 'mt-2 rounded-xl border' : undefined}
          />
        ) : null}
        {isMaximized ? (
          <ComponentPreviewDialog
            mode={mode === 'showcase' ? 'showcase' : 'default'}
            name={name}
            Component={Component}
            responsive={responsive}
            lang={lang}
            source={source}
            onSourceRequested={onSourceRequested}
            defaultSourceFile={defaultSourceFile}
            align={align}
            initialSize={size}
            controlState={controlState}
            controlDefinition={resolvedControlDefinition}
            controlContract={controlContract}
            showContextBar={showContextBar}
            figureType={figureType}
            themeMode={themeMode}
            onThemeModeChange={setThemeMode}
            controlPanelOpen={controlPanelOpen}
            controlPanelDefaultSize={controlPanelDefaultSize}
            onControlPanelOpenChange={setLocalControlPanelOpen}
            controlSlots={controlSlots}
            dialogActions={dialogActions}
            enableThemeSwitch={enableThemeSwitch}
            themeNameSelection={themeNameSelection}
            onThemeChange={onThemeChange}
            showAskAi={showAskAi}
            onClose={() => setIsMaximized(false)}
          />
        ) : null}
      </div>
      {caption ? (
        <p data-slot="component-preview-caption" className="mt-2 text-sm text-muted-foreground">
          {caption}
        </p>
      ) : null}
    </div>
  );
};
