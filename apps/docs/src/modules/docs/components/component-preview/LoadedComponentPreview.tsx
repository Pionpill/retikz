import type { FC, ReactNode } from 'react';
import { useCallback, useMemo, useState } from 'react';

import type { Lang } from '@/i18n';

import type { ComponentPreviewProps } from './ComponentPreview';
import { ComponentPreviewCard } from './ComponentPreviewCard';
import { mergePreviewControlSlots, resolveBuiltinControlSlots } from './controls';
import type { PreviewResourcesState } from './hooks/usePreviewResources';
import { buildConfiguredControlSlots } from './preview-panel';
import { resolvePreviewControlContract } from './registry';
import type { PreviewResourceRequest } from './registry/load-preview-resources';
import { preparePreviewSource } from './source-panel/prepare-preview-source';
import { isPreviewThemeDocument, PreviewTheme, usePreviewTheme } from './theme';
import type { PreviewControlContract, PreviewControlsDefinition, PreviewThemeSelection } from './types';

/** 仅在接近视口后加载资源和初始化预览 */
type LoadedPreviewProps = ComponentPreviewProps & {
  request: PreviewResourceRequest & { lang: Lang };
  resourcesState: Extract<PreviewResourcesState, { status: 'ready' | 'loading' }>;
  loading: ReactNode;
};
const LoadedComponentPreview: FC<LoadedPreviewProps> = props => {
  const {
    responsive = false,
    mode: initialMode = 'default',
    request,
    resourcesState,
    loading,
    defaultSourceFile,
    controls,
    controlPanelDefaultOpen,
    controlPanelDefaultSize,
    dialogActions,
    align = 'center',
    size = initialMode === 'showcase' ? 'xl' : 'md',
    previewClassName,
    hideCode,
    type,
    showTools = true,
    showBottomStartControls = true,
    caption,
  } = props;
  const [mode, setMode] = useState(initialMode);
  const [sourceBuilder, setSourceBuilder] = useState<typeof preparePreviewSource>(() => preparePreviewSource);
  const [sourceError, setSourceError] = useState<Error>();
  const sourceRequested = sourceBuilder !== preparePreviewSource;
  const requestSource = useCallback(() => {
    return import('./source-panel/build-preview-source')
      .then(({ buildPreviewSource }) => setSourceBuilder(() => buildPreviewSource))
      .catch((cause: Error) => setSourceError(cause));
  }, []);
  const [themeNameSelection, setThemeSelection] = useState<PreviewThemeSelection>('inherit');
  const controlOptions = controls ?? {};
  const { name, diffFrom, sourceFiles, lang, segments } = request;
  const isSchematicPreview = segments[0] === 'schematic' || name.startsWith('/schematic/');
  const isDataPreview = (segments[0] === 'viz' && segments[1] === 'data') || name.startsWith('/viz/data/');
  const enableThemeSwitch = !isSchematicPreview && !isDataPreview && isPreviewThemeDocument(segments[0]);
  const effectiveThemeSelection = enableThemeSwitch ? themeNameSelection : PreviewTheme.Default;
  const previewTheme = usePreviewTheme(effectiveThemeSelection);
  const controlsDisabled = request.controlsDisabled;
  const explicitControlsName = request.controlName;

  const resources = resourcesState.status === 'ready' ? resourcesState.resources : undefined;
  const mod = resources?.module;
  const rawSource = resources?.rawSource;
  const Component = mod?.default;

  const controlModule = resources?.controlModule;
  const controlContract: PreviewControlContract | undefined = controlsDisabled
    ? undefined
    : explicitControlsName === null
      ? (resolvePreviewControlContract(controlModule, lang) ?? resolvePreviewControlContract(mod, lang))
      : resolvePreviewControlContract(controlModule, lang);
  const controlDefinition: PreviewControlsDefinition | undefined = controlContract?.controls;

  const codeInitiallyHidden = hideCode ?? (controlDefinition !== undefined || mode === 'simple');
  const baselineRawSource = resources?.baselineRawSource;
  const irJsonOverride = resources?.irJsonOverride;
  const vanillaOverride = resources?.vanillaOverride;
  const vanillaModule = resources?.vanillaModule;
  const vanillaSvg = typeof vanillaModule?.svg === 'string' ? vanillaModule.svg : undefined;
  const previewSource = mod?.previewSource;
  const exportedPreviewIR = mod?.previewIR;

  const sourceResult = useMemo(
    () =>
      Component && resourcesState.status === 'ready' && rawSource !== undefined
        ? sourceBuilder({
            Component,
            previewSource,
            name,
            key: resourcesState.key,
            segments,
            rawSource,
            sourceFiles,
            diffFrom,
            baselineRawSource,
            sourceContents: resourcesState.resources.sourceContents,
            hideCode: false,
            includeGeneratedSources: sourceRequested,
            irJsonOverride,
            exportedPreviewIR,
            vanillaOverride,
            vanillaSvg,
            theme: previewTheme,
            lang,
          })
        : { source: undefined, previewIr: null },
    [
      Component,
      previewSource,
      name,
      resourcesState,
      segments,
      rawSource,
      sourceFiles,
      diffFrom,
      baselineRawSource,
      irJsonOverride,
      exportedPreviewIR,
      vanillaOverride,
      vanillaSvg,
      previewTheme,
      lang,
      sourceRequested,
      sourceBuilder,
    ],
  );

  if (sourceError) throw sourceError;
  if (resourcesState.status === 'loading') return loading;
  if (!mod || rawSource == null || !Component) return null;

  const configuredControlSlots =
    mode === 'default' && controlDefinition?.presentation === 'overlay'
      ? buildConfiguredControlSlots(controlDefinition.controls)
      : [];
  const builtinControlSlots = resolveBuiltinControlSlots({
    previewIr: sourceResult.previewIr,
    options: controlOptions,
  });
  const resolvedControlSlots = mergePreviewControlSlots(
    builtinControlSlots,
    configuredControlSlots,
    controlDefinition?.slots,
    controlOptions.slots,
  );

  return (
    <ComponentPreviewCard
      mode={mode}
      onModeChange={setMode}
      name={name}
      Component={Component}
      responsive={responsive}
      lang={lang}
      source={sourceResult.source}
      onSourceRequested={requestSource}
      buildSourceViews={
        !sourceRequested || previewSource?.buildViews === undefined
          ? undefined
          : values => previewSource.buildViews!({ lang, theme: previewTheme, values })
      }
      defaultSourceFile={defaultSourceFile}
      align={align}
      size={size}
      previewClassName={previewClassName}
      codeInitiallyHidden={codeInitiallyHidden}
      figureType={type}
      showTools={showTools}
      showBottomStartControls={showBottomStartControls}
      controlContract={controlContract}
      controlDefinition={controlDefinition}
      controlPanelDefaultOpen={controlPanelDefaultOpen}
      controlPanelDefaultSize={controlPanelDefaultSize}
      controlSlots={resolvedControlSlots}
      dialogActions={dialogActions}
      enableThemeSwitch={enableThemeSwitch}
      themeNameSelection={effectiveThemeSelection}
      onThemeChange={setThemeSelection}
      caption={caption}
    />
  );
};

export default LoadedComponentPreview;
