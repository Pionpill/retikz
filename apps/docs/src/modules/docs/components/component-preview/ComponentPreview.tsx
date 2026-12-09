import type { FC, ReactNode } from 'react';
import { lazy, Suspense, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { Lang } from '@/i18n';
import { cn } from '@/lib';
import { useDocLocation } from '@/modules/docs/layout/useDocLocation';
import { docPathSegments } from '@/modules/docs/layout/utils';

import { sizeClass } from './constants';
import { useDemoLocationContext } from './context/useDemoLocationContext';
import { usePreviewResources } from './hooks/usePreviewResources';
import { PreviewErrorBoundary } from './PreviewErrorBoundary';
import { PreviewViewport } from './PreviewViewport';
import type {
  AlignKey,
  ComponentPreviewFiles,
  PreviewActionSlot,
  PreviewControlsOptions,
  PreviewFigureType,
  PreviewMode,
  SizeKey,
} from './types';
import { normalizeComponentPreviewFiles } from './utils/preview-files';

const LazyPreview = lazy(() => import('./LoadedComponentPreview'));

export type ComponentPreviewProps = {
  /** 向 demo 提供绘图区实际宽高，默认关闭 */
  responsive?: boolean;
  /** 初始展示布局；default 为完整调试卡，showcase 为演示布局，simple 按图自然高度并仅保留左下精简操作 */
  mode?: PreviewMode;
  /** 主 demo 与附加源码文件；主 demo id 不含后缀，以 / 开头时相对 contents 根目录，其余相对当前页面 */
  files: ComponentPreviewFiles;
  /** React 源码视图默认选中的附加文件；缺省显示主 demo。 */
  defaultSourceFile?: string;
  /** 预览控制能力与局部插槽。 */
  controls?: PreviewControlsOptions;
  /** 属性面板是否默认打开；缺省时跟随 docs 全局设置 */
  controlPanelDefaultOpen?: boolean;
  /** 属性面板的默认尺寸百分比。桌面端为宽度，窄屏时等比作为高度
   * @default 25
   */
  controlPanelDefaultSize?: number;
  /** 全屏弹窗 header 动作。 */
  dialogActions?: Array<PreviewActionSlot>;
  /** 渲染区垂直对齐，默认 center */
  align?: AlignKey;
  /** 渲染区高度档位，showcase 默认 `xl`，常规模式默认 `md` */
  size?: SizeKey;
  /** 透传给 demo 渲染区父级 div 的 className，可覆盖默认高度 / p-5 / 居中等。 */
  previewClassName?: string;
  /** 源码初始可见性。未传时带 controls 或 simple 模式的预览默认隐藏，并在预览左下角提供展开入口。 */
  hideCode?: boolean;
  /** 叙述性图示的说明类型；指定后显示图示说明入口。 */
  type?: PreviewFigureType;
  /** 是否显示缩放、下载、渲染器等预览宿主工具栏，默认显示。 */
  showTools?: boolean;
  /** 是否显示预览区左下角的源码与控制锁定入口，默认显示。 */
  showBottomStartControls?: boolean;
  /** 紧跟在预览卡正下方的读图或操作说明。 */
  caption?: ReactNode;
};

/** MDX 内的演示卡入口。 */
export const ComponentPreview: FC<ComponentPreviewProps> = props => {
  const { size = props.mode === 'showcase' ? 'xl' : 'md', previewClassName } = props;
  const name = normalizeComponentPreviewFiles(props.files).name;
  return (
    <PreviewViewport name={name} size={size} className={previewClassName}>
      <PreviewErrorBoundary key={name}>
        <PreviewResources {...props} />
      </PreviewErrorBoundary>
    </PreviewViewport>
  );
};

/** 先解析当前 demo；缺失或仍在加载时不阻塞占位与错误提示。 */
const PreviewResources: FC<ComponentPreviewProps> = props => {
  const { files, controls, caption, size = props.mode === 'showcase' ? 'xl' : 'md' } = props;
  const { name, diffFrom, sourceFiles } = useMemo(() => normalizeComponentPreviewFiles(files), [files]);
  const loc = useDocLocation();
  const { i18n } = useTranslation();
  const lang: Lang = (i18n.resolvedLanguage ?? 'zh').startsWith('zh') ? 'zh' : 'en';

  const ctxSegments = useDemoLocationContext();
  const segments = useMemo(() => ctxSegments ?? (loc ? docPathSegments(loc) : null), [ctxSegments, loc]);
  const controlsName = controls?.name;
  const resourceRequest = useMemo(
    () =>
      segments === null
        ? null
        : {
            segments,
            name,
            lang,
            controlName: typeof controlsName === 'string' ? controlsName : null,
            controlsDisabled: controlsName === false,
            sourceFiles,
            diffFrom,
          },
    [controlsName, diffFrom, lang, name, segments, sourceFiles],
  );
  const resourcesState = usePreviewResources(resourceRequest);
  if (!resourceRequest || resourcesState.status === 'idle') return null;

  if (resourcesState.status === 'missing') {
    return (
      <div className="my-6">
        <div data-demo-error className="rounded-md border border-dashed px-4 py-3 text-sm text-muted-foreground">
          Demo <code className="rounded bg-muted px-1">{name}</code> not found at{' '}
          <code className="rounded bg-muted px-1">{resourcesState.key}</code>
        </div>
        {caption ? (
          <p data-slot="component-preview-caption" className="mt-2 text-sm text-muted-foreground">
            {caption}
          </p>
        ) : null}
      </div>
    );
  }

  if (resourcesState.status === 'error') {
    return (
      <div data-demo-error className="my-6 rounded-md border border-destructive/40 px-4 py-3 text-sm text-destructive">
        Failed to load demo <code>{name}</code> at <code>{resourcesState.key}</code>: {resourcesState.message}
      </div>
    );
  }

  const loading = (
    <div className="my-6">
      <div
        data-slot="component-preview-loading"
        className={cn('animate-pulse rounded-xl border bg-muted/30', sizeClass[size])}
        aria-hidden
      />
      {caption ? (
        <p data-slot="component-preview-caption" className="mt-2 text-sm text-muted-foreground">
          {caption}
        </p>
      ) : null}
    </div>
  );
  return (
    <Suspense fallback={loading}>
      <LazyPreview {...props} request={resourceRequest} resourcesState={resourcesState} loading={loading} />
    </Suspense>
  );
};
