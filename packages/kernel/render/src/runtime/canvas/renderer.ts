import type { ReconcilerPreparedCommit, SceneCommit } from '@retikz/reconciler';

import { sceneHasAnimations } from '../../animation';
import { RetikzRenderError, RetikzRenderErrorCode } from '../../error';
import type { HydrationController } from '../../hydration';
import { recoverHydrationSetupFailure } from '../../hydration/internal';
import type { InputRenderRuntimeConfig } from '../config';
import type { CanvasRenderer, CanvasRendererImmutableOptions } from '../renderer';
import { defineBuiltinRenderer } from '../renderer';
import { resolveCommitAnimationDiff } from '../runtime-options';
import type { RenderSceneFrame, SceneRuntimeSnapshot } from '../scene-frame';
import { createHydrationCleanupQueue, runBestEffortCleanup, runtimeStructuralEquals } from '../shared';
import type { CanvasAnimationState } from './animation';
import {
  canvasAnimationCommitRecoveryFailures,
  createCanvasAnimation,
  createCanvasAnimationCleanupQueue,
  recoverCanvasAnimationSetupFailure,
} from './animation';
import {
  captureBitmap,
  createBitmap,
  createIncrementalBitmap,
  paintBitmap,
  paintBitmapRegion,
  readCanvasHostStyle,
  resolveCanvasBitmapSize,
  resolvedDevicePixelRatio,
} from './bitmap';
import type { CanvasHostStyle } from './bitmap';
import type { CanvasDisplayItem } from './display-list';
import { buildDisplayList, prepareDisplayListUpdate } from './display-list';
import { createCanvasHydration } from './hydration';
import { collectCanvasImageHrefs, createCanvasImageLoader } from './images';
import { prepareCanvasScene } from './scene';

/** 创建内置 Canvas renderer */
export const createBuiltinCanvasRenderer = (
  host: HTMLCanvasElement,
  options: CanvasRendererImmutableOptions,
): CanvasRenderer => {
  const immutableOptions = Object.freeze({
    ...options,
    devicePixelRatio: resolvedDevicePixelRatio(options),
  });
  let currentSnapshot: SceneRuntimeSnapshot | undefined;
  let currentBitmap: HTMLCanvasElement | undefined;
  let currentAnimation: CanvasAnimationState | undefined;
  let currentHydration: HydrationController | undefined;
  let currentPaintConfig: InputRenderRuntimeConfig['animation'];
  let currentDisplayList: ReadonlyArray<CanvasDisplayItem> | undefined;
  let currentConfig: InputRenderRuntimeConfig | undefined;
  let currentHostStyle: CanvasHostStyle | undefined;
  const candidateHydrationCleanup = createHydrationCleanupQueue();
  const candidateAnimationCleanup = createCanvasAnimationCleanupQueue();

  const redraw = (): void => {
    if (currentSnapshot === undefined || currentConfig === undefined) return;

    const time =
      currentAnimation?.controls.time ??
      currentConfig.animation?.snapshotAt ??
      (currentConfig.animation?.enabled === false ? undefined : 0);
    const hostStyle = readCanvasHostStyle(host);
    const bitmap = createBitmap(
      host,
      resolveCanvasBitmapSize(currentSnapshot, currentConfig, immutableOptions),
      currentSnapshot,
      currentConfig,
      immutableOptions,
      hostStyle,
      time,
      undefined,
      imageLoader.getImage,
    );
    currentBitmap = bitmap;
    currentHostStyle = hostStyle;
    host.width = bitmap.width;
    host.height = bitmap.height;
    paintBitmap(host, bitmap);
    currentAnimation?.renderFrame();
  };
  const imageLoader = createCanvasImageLoader(redraw);
  const themeObserver = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(redraw);
  themeObserver?.observe(host.ownerDocument.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-theme', 'style'],
  });

  const prepare = (
    patch: Extract<SceneCommit, { kind: 'patch' }> | undefined,
    snapshot: SceneRuntimeSnapshot,
    config: InputRenderRuntimeConfig,
    frame: Pick<ReturnType<RenderSceneFrame['prepare']>, 'rootOf' | 'visitChanges'>,
  ): ReconcilerPreparedCommit => {
    if (
      patch &&
      !patch.patches.length &&
      !patch.root &&
      currentSnapshot &&
      currentBitmap &&
      runtimeStructuralEquals(currentConfig, config)
    ) {
      const size = resolveCanvasBitmapSize(snapshot, config, immutableOptions);
      if (
        host.width === size.width &&
        host.height === size.height &&
        runtimeStructuralEquals(currentHostStyle, readCanvasHostStyle(host))
      ) {
        const before = currentSnapshot;
        return {
          commit: () => {
            currentSnapshot = snapshot;
          },
          rollback: () => {
            currentSnapshot = before;
          },
          dispose: () => undefined,
        };
      }
    }
    const imageStage = imageLoader.stage(collectCanvasImageHrefs(snapshot));

    try {
      const animationDiff = resolveCommitAnimationDiff(currentSnapshot, snapshot, patch, frame);
      const replaceScene = patch === undefined;
      const reuseAnimation =
        currentAnimation !== undefined &&
        config.animation?.enabled !== false &&
        config.animation?.snapshotAt === undefined &&
        sceneHasAnimations(prepareCanvasScene(snapshot)) &&
        !replaceScene &&
        runtimeStructuralEquals(currentPaintConfig, config.animation);
      const candidateTime = reuseAnimation
        ? currentAnimation?.controls.time
        : (config.animation?.snapshotAt ?? (config.animation?.enabled === false ? undefined : 0));
      const animationCandidate = reuseAnimation ? currentAnimation?.stage(snapshot, config, animationDiff) : undefined;

      const targetSize = resolveCanvasBitmapSize(snapshot, config, immutableOptions);
      const bitmapSizeStable =
        currentBitmap?.width === targetSize.width &&
        currentBitmap.height === targetSize.height &&
        host.width === targetSize.width &&
        host.height === targetSize.height;
      const hostStyle = readCanvasHostStyle(host);
      const reuseBitmap =
        patch?.patches.length === 0 &&
        patch.root === undefined &&
        currentBitmap !== undefined &&
        bitmapSizeStable &&
        currentSnapshot?.scene === snapshot.scene &&
        runtimeStructuralEquals(currentPaintConfig, config.animation) &&
        runtimeStructuralEquals(currentHostStyle, hostStyle);

      const displayUpdate =
        reuseBitmap || !bitmapSizeStable
          ? undefined
          : prepareDisplayListUpdate(currentDisplayList, patch, frame.rootOf);

      // display list 会拒绝任意层级的 animation，dirty rollback 因而可安全读取 committed bitmap
      const incrementalBitmap =
        displayUpdate !== undefined && currentBitmap !== undefined
          ? createIncrementalBitmap(
              host,
              currentBitmap,
              snapshot,
              config,
              immutableOptions,
              hostStyle,
              candidateTime,
              animationCandidate,
              imageStage.getImage,
              displayUpdate,
            )
          : undefined;
      const bitmap = reuseBitmap
        ? currentBitmap
        : incrementalBitmap?.kind === 'dirty'
          ? incrementalBitmap.bitmap
          : incrementalBitmap?.kind === 'offscreen'
            ? currentBitmap
            : createBitmap(
                host,
                targetSize,
                snapshot,
                config,
                immutableOptions,
                hostStyle,
                candidateTime,
                animationCandidate,
                imageStage.getImage,
              );

      const candidateDisplayList = reuseBitmap
        ? currentDisplayList
        : (displayUpdate?.items ?? buildDisplayList(snapshot));
      const rollbackBitmap =
        reuseBitmap || currentSnapshot === undefined || incrementalBitmap !== undefined
          ? undefined
          : captureBitmap(host);

      const previousSnapshot = currentSnapshot;
      const previousBitmap = currentBitmap;
      const previousAnimation = currentAnimation;
      const previousHydration = currentHydration;
      const previousPaintConfig = currentPaintConfig;
      const previousDisplayList = currentDisplayList;
      const previousConfig = currentConfig;
      const previousHostStyle = currentHostStyle;
      const previousHostSize = Object.freeze({ width: host.width, height: host.height });
      let animation: CanvasAnimationState | undefined;

      const disposeCandidateAnimation = (): void => {
        if (reuseAnimation) return;

        const candidate = animation;
        if (candidate === undefined) return;

        candidateAnimationCleanup.dispose(candidate);
        if (animation === candidate) animation = undefined;
      };

      let rollbackAnimationRebind: (() => void) | undefined;
      let retryAnimationCommitRollback: (() => void) | undefined;
      let previousAnimationRunning: boolean | undefined;
      let hydration: HydrationController | undefined;

      const disposeCandidateHydration = (): void => {
        const candidate = hydration;
        if (candidate === undefined) return;

        candidateHydrationCleanup.dispose(candidate);
        hydration = undefined;
      };

      let committed = false;
      let rolledBack = false;
      let hostMutated = false;
      let committedBitmapMutated = false;
      let previousHydrationDisposeAttempted = false;

      return Object.freeze({
        commit: () => {
          if (!reuseBitmap) {
            if (incrementalBitmap?.kind === 'dirty' && previousBitmap !== undefined) {
              committedBitmapMutated = true;
              paintBitmapRegion(previousBitmap, incrementalBitmap.bitmap, incrementalBitmap.region, 'full');
              hostMutated = true;
              paintBitmapRegion(host, incrementalBitmap.bitmap, incrementalBitmap.region, 'full');
            } else if (incrementalBitmap === undefined) {
              hostMutated = true;
              host.width = targetSize.width;
              host.height = targetSize.height;
              paintBitmap(host, bitmap);
            }
          }

          if (reuseAnimation) animation = previousAnimation;
          else {
            try {
              animation = createCanvasAnimation(host, snapshot, config, immutableOptions, imageLoader.getImage);
            } catch (cause) {
              const setupFailure = recoverCanvasAnimationSetupFailure(cause);
              if (setupFailure !== undefined) {
                animation = setupFailure.state;
                candidateAnimationCleanup.retain(setupFailure.state);
                throw setupFailure.cause;
              }

              throw cause;
            }
          }

          if (reuseAnimation && animation !== undefined) {
            try {
              rollbackAnimationRebind = animationCandidate?.commit();
            } catch (cause) {
              const recovery =
                cause instanceof RetikzRenderError ? canvasAnimationCommitRecoveryFailures.get(cause) : undefined;
              if (recovery !== undefined) {
                retryAnimationCommitRollback = recovery.retryRollback;
                throw recovery.cause;
              }

              throw cause;
            }
          }

          if (!reuseAnimation && previousAnimation !== undefined) {
            previousAnimationRunning = previousAnimation.controls.running;
            previousAnimationRunning = previousAnimation.suspend();
          }

          if (previousHydration !== undefined) {
            previousHydrationDisposeAttempted = true;
            previousHydration.dispose();
          }

          try {
            hydration = createCanvasHydration(host, snapshot, config, animation);
          } catch (cause) {
            const setupFailure = recoverHydrationSetupFailure(cause);
            if (setupFailure !== undefined) {
              hydration = setupFailure.controller;
              throw setupFailure.cause;
            }

            throw cause;
          }

          currentSnapshot = snapshot;
          currentBitmap = incrementalBitmap === undefined ? bitmap : previousBitmap;
          currentHydration = hydration;
          currentAnimation = animation;
          currentPaintConfig = config.animation;
          currentDisplayList = candidateDisplayList;
          currentConfig = config;
          currentHostStyle = hostStyle;
          imageStage.commit();
          committed = true;
        },
        rollback: () => {
          rolledBack = true;
          runBestEffortCleanup([
            () => {
              const retry = retryAnimationCommitRollback;
              if (retry !== undefined) {
                retry();
                if (retryAnimationCommitRollback === retry) retryAnimationCommitRollback = undefined;
              }

              rollbackAnimationRebind?.();
            },
            disposeCandidateHydration,
            ...(!reuseAnimation ? [disposeCandidateAnimation] : []),
            () => {
              if (previousAnimationRunning !== undefined) previousAnimation?.resume(previousAnimationRunning);
            },
            () => {
              if (incrementalBitmap?.kind === 'dirty') {
                if (committedBitmapMutated && previousBitmap !== undefined) {
                  paintBitmapRegion(previousBitmap, incrementalBitmap.rollback, incrementalBitmap.region, 'region');
                }

                if (hostMutated) {
                  paintBitmapRegion(host, incrementalBitmap.rollback, incrementalBitmap.region, 'region');
                }
              } else if (incrementalBitmap === undefined && hostMutated) {
                host.width = previousHostSize.width;
                host.height = previousHostSize.height;
                paintBitmap(host, rollbackBitmap ?? previousBitmap);
              }
            },
            () => {
              currentSnapshot = previousSnapshot;
              currentBitmap = previousBitmap;
              currentHydration = previousHydration;
              currentAnimation = previousAnimation;
              currentPaintConfig = previousPaintConfig;
              currentDisplayList = previousDisplayList;
              currentConfig = previousConfig;
              currentHostStyle = previousHostStyle;
            },
            () => {
              if (
                !previousHydrationDisposeAttempted ||
                previousHydration === undefined ||
                previousSnapshot === undefined ||
                previousConfig === undefined
              ) {
                return;
              }

              previousHydration.dispose();

              try {
                currentHydration = createCanvasHydration(host, previousSnapshot, previousConfig, previousAnimation);
              } catch (cause) {
                const setupFailure = recoverHydrationSetupFailure(cause);
                if (setupFailure !== undefined) {
                  currentHydration = setupFailure.controller;
                  throw setupFailure.cause;
                }

                throw cause;
              }
            },
            () => imageStage.rollback(),
          ]);
        },
        dispose: () => {
          runBestEffortCleanup([
            ...(rolledBack
              ? [
                  () => {
                    const retry = retryAnimationCommitRollback;
                    if (retry === undefined) return;

                    retry();
                    if (retryAnimationCommitRollback === retry) retryAnimationCommitRollback = undefined;
                  },
                  () => {
                    disposeCandidateHydration();
                  },
                  ...(!reuseAnimation ? [disposeCandidateAnimation] : []),
                ]
              : []),
            ...(committed && !rolledBack && !reuseAnimation && previousAnimation !== undefined
              ? [() => candidateAnimationCleanup.dispose(previousAnimation)]
              : []),
            () => imageStage.dispose(),
          ]);
        },
      });
    } catch (cause) {
      imageStage.rollback();
      throw cause;
    }
  };

  return defineBuiltinRenderer(
    {
      backend: 'canvas',
      host,
      capability: 'entity',
      read: () => {
        if (currentSnapshot === undefined)
          throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'Canvas renderer is not committed');

        return Object.freeze({
          revision: currentSnapshot.revision,
          ...(currentAnimation === undefined ? {} : { animation: currentAnimation.controls }),
        });
      },
      dispose: () => {
        const hydration = currentHydration;
        const animation = currentAnimation;
        runBestEffortCleanup([
          () => {
            hydration?.dispose();
            if (currentHydration === hydration) currentHydration = undefined;
          },
          () => candidateHydrationCleanup.disposePending(),
          () => {
            if (animation !== undefined) candidateAnimationCleanup.dispose(animation);
            if (currentAnimation === animation) currentAnimation = undefined;
          },
          () => candidateAnimationCleanup.disposePending(),
          () => themeObserver?.disconnect(),
          () => imageLoader.dispose(),
          () => {
            currentBitmap = undefined;
            currentSnapshot = undefined;
            currentPaintConfig = undefined;
            currentDisplayList = undefined;
            currentConfig = undefined;
          },
        ]);
      },
    },
    (message, snapshot, config, _mode, frame) =>
      prepare(message.kind === 'patch' ? message : undefined, snapshot, config, frame),
  );
};
