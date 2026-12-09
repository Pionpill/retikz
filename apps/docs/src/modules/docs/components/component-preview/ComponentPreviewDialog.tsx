import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  Hand,
  RotateCcw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { FC } from 'react';
import { useState } from 'react';

import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import type { Lang } from '@/i18n';
import { cn } from '@/lib';
import { useAiChatStore } from '@/modules/docs/ai-chat/useAiChatStore';
import { useComponentPreviewStore, useRightPanelStore } from '@/modules/docs/store';

import { ComponentPreviewShowcase } from './ComponentPreviewShowcase';
import { ToolbarIconButton } from './components';
import { alignClass, DOT_PATTERN_STYLE, sizeClass } from './constants';
import { PreviewResizeHandle, PreviewWorkspace } from './control-panel';
import { mergePreviewControlSlots } from './controls';
import {
  downloadPreviewImage,
  buildPreviewToolSlots,
  buildPreviewControlsLockSlot,
  PAN_STEP,
  PreviewToolbar,
  PreviewToolbarButton,
  RendererModeButton,
  usePreviewPanelState,
  ZOOM_FACTOR,
} from './preview-panel';
import { SourcePanel } from './source-panel/SourcePanel';
import { useSourcePanelState } from './source-panel/useSourcePanelState';
import type {
  AlignKey,
  ComponentPreviewDemoComponent,
  ComponentRenderSource,
  PreviewActionSlot,
  PreviewControlContract,
  PreviewControlsDefinition,
  PreviewControlSlot,
  PreviewControlState,
  PreviewFigureType,
  PreviewThemeMode,
  PreviewThemeSelection,
  SizeKey,
} from './types';
import { buildAskAiPrompt } from './utils';

export type ComponentPreviewDialogProps = {
  /** 向 demo 提供绘图区实际宽高，默认关闭 */
  responsive?: boolean;
  /** 与卡片一致的展示模式 */
  mode?: 'default' | 'showcase';
  /** demo 文件名，用于 header 标识与下载文件名。 */
  name: string;
  /** 默认 React demo 组件。 */
  Component: ComponentPreviewDemoComponent;
  /** 当前文档语言。 */
  lang?: Lang;
  /** 不可变源码视图定义；缺省时预览区占满弹窗。 */
  source?: ComponentRenderSource;
  /** 打开演示模式源码时通知资源宿主 */
  onSourceRequested?: () => void;
  /** React 源码视图默认选中的文件名。 */
  defaultSourceFile?: string;
  /** 预览内容垂直对齐方式。 */
  align: AlignKey;
  /** 从 ComponentPreview 原始配置初始化，不读取 card controller 当前 size。 */
  initialSize: SizeKey;
  /** 与所属 Card 双向共享的业务控件状态 */
  controlState: PreviewControlState;
  /** 与所属 Card 共享的声明式 controls definition */
  controlDefinition?: PreviewControlsDefinition;
  /** 与所属 Card 共享的完整 controls contract */
  controlContract?: PreviewControlContract;
  /** 是否显示预览上下文栏 */
  showContextBar: boolean;
  /** 叙述性图示的说明类型。 */
  figureType?: PreviewFigureType;
  /** 与所属 Card 共享的局部主题 */
  themeMode: PreviewThemeMode;
  /** 更新 Card/Dialog 共享的局部主题 */
  onThemeModeChange: (themeMode: PreviewThemeMode) => void;
  /** 是否显示单预览 Theme 切换器。 */
  enableThemeSwitch?: boolean;
  /** 当前预览实际生效的 Theme。 */
  /** 当前单预览 Theme 选择。 */
  themeNameSelection?: PreviewThemeSelection;
  /** 更新当前单预览 Theme 选择。 */
  onThemeChange?: (themeName: PreviewThemeSelection) => void;
  /** 与所属 Card 共享的属性面板打开状态 */
  controlPanelOpen: boolean;
  /** 属性面板的默认尺寸百分比。桌面端为宽度，窄屏时等比作为高度 */
  controlPanelDefaultSize?: number;
  /** 更新 Card/Dialog 共享的属性面板打开状态 */
  onControlPanelOpenChange: (open: boolean) => void;
  /** 针对弹窗独立 runtime 求值的预览控制定义。 */
  controlSlots?: Array<PreviewControlSlot>;
  /** 针对弹窗独立 runtime 求值的 header 动作定义。 */
  dialogActions?: Array<PreviewActionSlot>;
  /** 是否展示源码 header 的 Ask AI 动作。 */
  showAskAi?: boolean;
  /** 关闭并卸载弹窗。 */
  onClose: () => void;
};

/** 构建只属于全屏预览区的平移、缩放与拖拽工具。 */
const buildDialogPreviewToolSlots = (state: ReturnType<typeof usePreviewPanelState>): Array<PreviewControlSlot> => [
  {
    id: 'dialog-preview-tools',
    placement: 'bottom-end',
    visibility: 'hover',
    render: () => (
      <PreviewToolbar>
        <PreviewToolbarButton label="Pan up" onClick={() => state.panBy(0, -PAN_STEP)}>
          <ArrowUp className="size-3.5" />
        </PreviewToolbarButton>
        <PreviewToolbarButton label="Pan left" onClick={() => state.panBy(-PAN_STEP, 0)}>
          <ArrowLeft className="size-3.5" />
        </PreviewToolbarButton>
        <PreviewToolbarButton label="Pan right" onClick={() => state.panBy(PAN_STEP, 0)}>
          <ArrowRight className="size-3.5" />
        </PreviewToolbarButton>
        <PreviewToolbarButton label="Pan down" onClick={() => state.panBy(0, PAN_STEP)}>
          <ArrowDown className="size-3.5" />
        </PreviewToolbarButton>
        <PreviewToolbarButton label="Zoom in" onClick={() => state.zoomBy(ZOOM_FACTOR)}>
          <ZoomIn className="size-3.5" />
        </PreviewToolbarButton>
        <PreviewToolbarButton label="Zoom out" onClick={() => state.zoomBy(1 / ZOOM_FACTOR)}>
          <ZoomOut className="size-3.5" />
        </PreviewToolbarButton>
        <PreviewToolbarButton
          label={state.dragEnabled ? 'Disable drag' : 'Enable drag'}
          pressed={state.dragEnabled}
          onClick={state.toggleDrag}
        >
          <Hand className="size-3.5" />
        </PreviewToolbarButton>
      </PreviewToolbar>
    ),
  },
];

/** 拥有独立预览与源码 controller 的全屏演示弹窗。 */
export const ComponentPreviewDialog: FC<ComponentPreviewDialogProps> = props => {
  const {
    responsive = false,
    mode = 'default',
    name,
    Component,
    lang = 'zh',
    source,
    onSourceRequested,
    defaultSourceFile,
    align,
    initialSize,
    controlState,
    controlDefinition,
    controlContract,
    showContextBar,
    figureType,
    themeMode,
    onThemeModeChange,
    enableThemeSwitch = false,
    themeNameSelection = 'inherit',
    onThemeChange,
    controlPanelOpen,
    controlPanelDefaultSize,
    onControlPanelOpenChange,
    controlSlots,
    dialogActions,
    showAskAi = true,
    onClose,
  } = props;

  const [previewWidth, setPreviewWidth] = useState(0);
  const [globalDefaults] = useState(() => {
    const { rendererMode, dragEnabled } = useComponentPreviewStore.getState();
    return { rendererMode, dragEnabled };
  });

  const sourceState = useSourcePanelState(source, defaultSourceFile);
  const previewState = usePreviewPanelState({
    controlState,
    rendererMode: globalDefaults.rendererMode,
    rendererModeOverride: mode === 'default' ? sourceState.activeRendererMode : undefined,
    size: initialSize,
    dragEnabled: globalDefaults.dragEnabled,
    expanded: true,
    hovered: true,
    pinned: true,
  });

  const openAi = useRightPanelStore(state => state.openAi);
  const fillAiDraft = useAiChatStore(state => state.fillDraftAndFocus);
  const aiCurrentPage = useAiChatStore(state => state.currentPage);
  const hasCode = sourceState.views.length > 0;

  const previewToolSlots = buildDialogPreviewToolSlots(previewState);
  const resolvedDialogControlSlots = mergePreviewControlSlots(controlSlots, previewToolSlots, [
    buildPreviewControlsLockSlot(),
  ]);
  const downloadLabel = previewState.rendererMode === 'canvas' ? 'Download PNG' : 'Download SVG';

  const handleAskAi = () => {
    const promptLang = aiCurrentPage?.lang ?? 'zh';
    const pageTitle = aiCurrentPage?.title ?? '';
    openAi();
    fillAiDraft(buildAskAiPrompt(promptLang, pageTitle, '', name));
  };

  const previewPanel = (
    <PreviewWorkspace
      definition={controlDefinition}
      controlContract={controlContract}
      controlState={controlState}
      showContextBar={showContextBar}
      figureType={figureType}
      themeMode={themeMode}
      onThemeModeChange={onThemeModeChange}
      enableThemeSwitch={enableThemeSwitch}
      themeNameSelection={themeNameSelection}
      onThemeChange={onThemeChange}
      controlPanelOpen={controlPanelOpen}
      controlPanelDefaultSize={controlPanelDefaultSize}
      controlDensity="default"
      onControlPanelOpenChange={onControlPanelOpenChange}
      previewState={previewState}
      Component={Component}
      responsive={responsive}
      lang={lang}
      activeRender={sourceState.activeRender}
      controlSlots={resolvedDialogControlSlots}
      previewClassName={cn('flex h-full w-full justify-center overflow-hidden p-5 select-none', alignClass[align])}
      previewStyle={DOT_PATTERN_STYLE}
      pinControlsOnClick={false}
    />
  );

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[90vh] max-h-[900px] w-[96vw] max-w-[1500px] flex-col gap-0 overflow-hidden p-0 sm:max-w-[1500px]"
      >
        <header className="flex shrink-0 items-center justify-between border-b px-4 py-2">
          <DialogTitle className="font-mono text-sm font-normal text-muted-foreground">{name}</DialogTitle>
          <div className="flex items-center gap-1">
            {dialogActions?.map(action => (
              <span key={action.id}>{action.render(previewState.runtime)}</span>
            ))}
            {mode === 'default' ? (
              <>
                <RendererModeButton
                  rendererMode={previewState.rendererMode}
                  disabled={previewState.rendererModeFixed}
                  onToggle={previewState.toggleRendererMode}
                />
                <ToolbarIconButton
                  label="Reset"
                  title="Reset"
                  disabled={!previewState.isTransformed}
                  onClick={previewState.resetTransform}
                >
                  <RotateCcw className="size-4" />
                </ToolbarIconButton>
                <ToolbarIconButton
                  label={downloadLabel}
                  title={downloadLabel}
                  onClick={() =>
                    downloadPreviewImage(previewState.renderPaneRef.current, name, previewState.rendererMode)
                  }
                >
                  <Download className="size-4" />
                </ToolbarIconButton>
              </>
            ) : null}
            <DialogClose asChild>
              <ToolbarIconButton label="Close" title="Close">
                <X className="size-4" />
              </ToolbarIconButton>
            </DialogClose>
          </div>
        </header>
        {mode === 'showcase' ? (
          <div className="min-h-0 flex-1 overflow-auto p-4">
            <ComponentPreviewShowcase
              width={previewWidth}
              onAskAi={showAskAi ? handleAskAi : undefined}
              Component={Component}
              responsive={responsive}
              lang={lang}
              previewState={previewState}
              sourceState={sourceState}
              onSourceRequested={onSourceRequested}
              definition={controlDefinition}
              controlContract={controlContract}
              tools={mergePreviewControlSlots(
                controlSlots,
                buildPreviewToolSlots({
                  compactSizes: true,
                  width: previewWidth,
                  onWidthChange: setPreviewWidth,
                  lang,
                  ...previewState,
                  onSizeChange: previewState.setSize,
                  name,
                }),
              )}
              themeMode={themeMode}
              onThemeModeChange={onThemeModeChange}
              enableThemeSwitch={enableThemeSwitch}
              themeNameSelection={themeNameSelection}
              onThemeChange={onThemeChange}
              className={sizeClass[previewState.size]}
            />
          </div>
        ) : hasCode ? (
          <ResizablePanelGroup direction="horizontal" className="min-h-0 flex-1">
            <ResizablePanel defaultSize={60} minSize={30} maxSize={85}>
              {previewPanel}
            </ResizablePanel>
            <PreviewResizeHandle />
            <ResizablePanel defaultSize={40} minSize={15}>
              <SourcePanel
                state={sourceState}
                headerActions={
                  showAskAi ? (
                    <ToolbarIconButton label="Ask AI" title="Ask AI" onClick={handleAskAi}>
                      <Sparkles className="size-4" />
                    </ToolbarIconButton>
                  ) : undefined
                }
                className="h-full min-w-0 bg-muted/30"
                codeClassName="[&_code]:!text-sm [&_pre]:!text-xs"
                showLineNumbers
              />
            </ResizablePanel>
          </ResizablePanelGroup>
        ) : (
          <div className="min-h-0 flex-1">{previewPanel}</div>
        )}
      </DialogContent>
    </Dialog>
  );
};
