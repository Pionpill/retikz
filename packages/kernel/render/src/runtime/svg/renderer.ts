import type { ReconcilerPreparedCommit, SceneIdentity } from '@retikz/reconciler';

import { sceneHasAnimations } from '../../animation';
import { RetikzRenderError, RetikzRenderErrorCode } from '../../error';
import type { HydrationController } from '../../hydration';
import { recoverHydrationSetupFailure } from '../../hydration/internal';
import { prepareRuntimeSceneContent } from '../../shared';
import type { SvgNode } from '../../svg';
import { buildSvgDocument } from '../../svg';
import type { InputRenderRuntimeConfig } from '../config';
import type { SvgRenderer, SvgRendererImmutableOptions } from '../renderer';
import { defineBuiltinRenderer } from '../renderer';
import { resolveCommitAnimationDiff } from '../runtime-options';
import type { RenderSceneFrame, SceneRuntimeSnapshot } from '../scene-frame';
import {
  createHydrationCleanupQueue,
  createSceneIdentityMap,
  runBestEffortCleanup,
  runtimeStructuralEquals,
} from '../shared';
import type { SceneIdentityMap } from '../shared';
import type { SvgAnimationControl, SvgAnimationState } from './animation';
import { createSvgAnimationCleanupQueue, createSvgAnimationState, groupSvgWaapiElements } from './animation';
import {
  createMutationJournal,
  createSvgElement,
  descriptorMatchesElement,
  descriptorOwnedAttributes,
  descriptorOwnedStyles,
  reconcileElement,
} from './dom';
import type { MutationJournal } from './dom';
import { createSvgHydration } from './hydration';
import type { EntitySceneOutputPatch, PreparedEntityPatch, ScenePatch } from './patch';
import {
  canApplyEntityPatch,
  primitiveHasAnimation,
  primitiveNeedsDerivedResource,
  simpleScenes,
  stageSvgElements,
  supportsEntityPatch,
} from './patch';
import {
  buildFullElementIndex,
  buildSubtreeDescriptor,
  indexSubtreeElements,
  reconcileFullIdentityDocument,
  svgPatchSubtree,
} from './subtree';

/** 生成一次完整 SVG 候选 descriptor */
const buildDescriptor = (
  snapshot: SceneRuntimeSnapshot,
  config: InputRenderRuntimeConfig,
  options: SvgRendererImmutableOptions,
): SvgNode =>
  buildSvgDocument(prepareRuntimeSceneContent(snapshot.scene), {
    idPrefix: options.idPrefix,
    animate: config.animation?.enabled,
    snapshotAt: config.animation?.snapshotAt,
  });

/** 创建内置 SVG renderer */
export const createBuiltinSvgRenderer = (host: SVGSVGElement, options: SvgRendererImmutableOptions): SvgRenderer => {
  let currentSnapshot: SceneRuntimeSnapshot | undefined;
  let currentAnimation: SvgAnimationState | undefined;
  let currentHydration: HydrationController | undefined;
  let currentOwnedAttributes = new Set<string>();
  let currentOwnedStyles = new Set<string>();
  let currentElements = createSceneIdentityMap<SVGElement>([]);
  let currentAnimationConfig: InputRenderRuntimeConfig['animation'];
  let currentConfig: InputRenderRuntimeConfig | undefined;
  const candidateHydrationCleanup = createHydrationCleanupQueue();
  const candidateAnimationCleanup = createSvgAnimationCleanupQueue();

  const prepare = (
    patch: ScenePatch | undefined,
    snapshot: SceneRuntimeSnapshot,
    config: InputRenderRuntimeConfig,
    frame: Pick<ReturnType<RenderSceneFrame['prepare']>, 'rootOf' | 'visitChanges'>,
    mode: 'create' | 'adopt' = 'create',
  ): ReconcilerPreparedCommit => {
    if (patch && !patch.patches.length && currentSnapshot && runtimeStructuralEquals(config, currentConfig)) {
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
    // 局部属性变化且没有资源、动画或事件索引要重建时，仅访问补丁指定的宿主。
    if (
      patch &&
      patch.patches.length &&
      currentSnapshot &&
      !currentAnimation &&
      !currentHydration &&
      currentConfig &&
      runtimeStructuralEquals(currentConfig, config) &&
      supportsEntityPatch(currentSnapshot) &&
      !currentSnapshot.scene.animations.length &&
      patch.patches.every(item => item.kind === 'update')
    ) {
      const updates: Array<{ element: SVGElement; descriptor: SvgNode; children: boolean }> = [];
      for (const item of patch.patches) {
        const subtree = svgPatchSubtree(item);
        if (primitiveHasAnimation(subtree.primitive) || primitiveNeedsDerivedResource(subtree.primitive)) break;
        const element = currentElements.get(item.identity);
        if (!element || !host.contains(element))
          throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG update target is missing');
        const descriptor = buildSubtreeDescriptor(snapshot, subtree, config, options);
        if (element.localName !== descriptor.tag) break;
        updates.push({ element, descriptor, children: item.primitive.type !== 'group' });
      }
      if (updates.length === patch.patches.length) {
        const before = currentSnapshot;
        const journal = createMutationJournal();
        return {
          commit: () => {
            for (const { element, descriptor, children } of updates)
              reconcileElement(element, descriptor, journal, false, undefined, undefined, children);
            currentSnapshot = snapshot;
            simpleScenes.set(snapshot.scene, true);
          },
          rollback: () => {
            journal.rollback();
            currentSnapshot = before;
          },
          dispose: () => undefined,
        };
      }
    }
    const entityPatch =
      runtimeStructuralEquals(config.animation, currentAnimationConfig) &&
      canApplyEntityPatch(currentSnapshot, patch, snapshot)
        ? patch
        : undefined;
    const descriptor = entityPatch === undefined ? buildDescriptor(snapshot, config, options) : undefined;
    let initialTree: { root: SVGSVGElement; elements: SceneIdentityMap<SVGElement> } | undefined;
    if (descriptor !== undefined) {
      const stagedHost = createSvgElement(host.ownerDocument, descriptor);
      if (!(stagedHost instanceof host.ownerDocument.defaultView!.SVGSVGElement)) {
        throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG full descriptor root is invalid');
      }

      const elements = buildFullElementIndex(stagedHost, descriptor, snapshot, config, host);
      if (currentSnapshot === undefined && mode === 'create' && !host.hasChildNodes()) {
        initialTree = { root: stagedHost, elements };
      }
    }

    const entityPatches = entityPatch?.patches as ReadonlyArray<EntitySceneOutputPatch> | undefined;
    const canAdopt = mode === 'adopt' && descriptor !== undefined && descriptorMatchesElement(host, descriptor, true);
    const replaceAdoptedSeed = mode === 'adopt' && descriptor !== undefined && !canAdopt;
    const previousSnapshot = currentSnapshot;
    const previousAnimation = currentAnimation;
    const previousHydration = currentHydration;
    const previousOwnedAttributes = currentOwnedAttributes;
    const previousOwnedStyles = currentOwnedStyles;
    const previousElements = currentElements;
    const previousAnimationConfig = currentAnimationConfig;
    const previousConfig = currentConfig;
    const nextOwnedAttributes =
      descriptor === undefined ? currentOwnedAttributes : descriptorOwnedAttributes(descriptor);
    const nextOwnedStyles = descriptor === undefined ? currentOwnedStyles : descriptorOwnedStyles(descriptor);
    const candidates = stageSvgElements(currentElements);
    const elementFor = (identity: SceneIdentity) => {
      const element = candidates.get(identity);
      if (!element || (!candidates.isPrepared(identity) && element !== host && !host.contains(element)))
        throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG update target is missing');
      return element;
    };
    const preparedPatches: ReadonlyArray<PreparedEntityPatch> =
      entityPatches?.map(outputPatch => {
        if (outputPatch.kind === 'remove') {
          const element = elementFor(outputPatch.identity);
          candidates.delete(outputPatch.identity);
          return { kind: 'remove', element };
        }
        if (outputPatch.kind === 'move')
          return {
            kind: 'move',
            element: elementFor(outputPatch.identity),
            parent: elementFor(outputPatch.parent),
            before: outputPatch.before ? elementFor(outputPatch.before) : null,
          };
        const subtree = svgPatchSubtree(outputPatch);
        const subtreeDescriptor = buildSubtreeDescriptor(snapshot, subtree, config, options);
        if (outputPatch.kind === 'insert') {
          const parent = elementFor(outputPatch.parent);
          const before = outputPatch.before ? elementFor(outputPatch.before) : null;
          const element = createSvgElement(host.ownerDocument, subtreeDescriptor);
          indexSubtreeElements(element, subtree, candidates);
          return { kind: 'insert', element, parent, before };
        }
        const existing = elementFor(outputPatch.identity);
        const element =
          existing.localName === subtreeDescriptor.tag
            ? existing
            : createSvgElement(host.ownerDocument, subtreeDescriptor);
        if (element !== existing) candidates.set(outputPatch.identity, element);
        return {
          kind: 'update',
          element,
          existing,
          descriptor: subtreeDescriptor,
          group: outputPatch.primitive.type === 'group',
        };
      }) ?? [];
    if (entityPatches)
      frame.visitChanges((identity, _before, after) => {
        if (!after) candidates.delete(identity);
      });
    let animation: SvgAnimationState | undefined;
    let animationTransition:
      | Readonly<{ created: ReadonlyArray<SvgAnimationControl>; retired: ReadonlyArray<SvgAnimationControl> }>
      | undefined;
    const suspendedAnimation: Array<Readonly<{ control: SvgAnimationControl; running: boolean }>> = [];
    let hydration: HydrationController | undefined;

    const disposeCandidateHydration = (): void => {
      const candidate = hydration;
      if (candidate === undefined) return;

      candidateHydrationCleanup.dispose(candidate);
      hydration = undefined;
    };

    let journal: MutationJournal | undefined;
    let committed = false;
    let rolledBack = false;
    let previousHydrationDisposeAttempted = false;
    const replaceScene = patch === undefined;
    const preserveAnimation = !replaceScene && runtimeStructuralEquals(currentAnimationConfig, config.animation);

    return Object.freeze({
      commit: () => {
        journal = createMutationJournal();
        if (entityPatch !== undefined) {
          for (const prepared of preparedPatches) {
            if (prepared.kind === 'remove') {
              const element = prepared.element;
              const parent = element.parentNode!;
              const next = element.nextSibling;
              journal.mutate(
                () => element.remove(),
                () => parent.insertBefore(element, next),
              );
              continue;
            }

            if (prepared.kind === 'move') {
              const element = prepared.element;
              const parent = prepared.parent;
              const before = prepared.before;
              const previousParent = element.parentNode;
              const previousNext = element.nextSibling;
              journal.mutate(
                () => parent.insertBefore(element, before),
                () => {
                  if (previousParent === null) element.remove();
                  else previousParent.insertBefore(element, previousNext);
                },
              );
              continue;
            }

            if (prepared.kind === 'insert') {
              const parent = prepared.parent;
              const before = prepared.before;
              const element = prepared.element;
              journal.mutate(
                () => parent.insertBefore(element, before),
                () => element.remove(),
              );
              continue;
            }

            const { existing, element } = prepared;
            if (element !== existing) {
              const parent = existing.parentNode!;
              journal.mutate(
                () => parent.replaceChild(element, existing),
                () => parent.replaceChild(existing, element),
              );
            } else
              reconcileElement(existing, prepared.descriptor, journal, false, undefined, undefined, !prepared.group);
          }
          journal.mutate(candidates.publish, candidates.restore);
        } else if (initialTree !== undefined && descriptor !== undefined && !host.hasChildNodes()) {
          // 空宿主首挂直接接入准备好的子树；根身份已绑定真实宿主
          const { root, elements } = initialTree;
          reconcileElement(host, descriptor, journal, true, previousOwnedAttributes, previousOwnedStyles, false);
          while (root.firstChild !== null) {
            const child = root.firstChild;
            journal.mutate(
              () => host.appendChild(child),
              () => root.prepend(child),
            );
          }
          currentElements = elements;
        } else if (!canAdopt && descriptor !== undefined) {
          if (replaceAdoptedSeed) {
            reconcileElement(
              host,
              { ...descriptor, children: [] },
              journal,
              true,
              previousOwnedAttributes,
              previousOwnedStyles,
            );

            for (const child of descriptor.children ?? []) {
              const node =
                typeof child === 'string'
                  ? host.ownerDocument.createTextNode(child)
                  : createSvgElement(host.ownerDocument, child);
              journal.mutate(
                () => host.appendChild(node),
                () => node.remove(),
              );
            }
          } else {
            if (previousSnapshot !== undefined) {
              reconcileFullIdentityDocument(
                host,
                descriptor,
                snapshot,
                config,
                currentElements,
                journal,
                previousOwnedAttributes,
                previousOwnedStyles,
              );
            } else {
              reconcileElement(host, descriptor, journal, true, previousOwnedAttributes, previousOwnedStyles);
            }
          }

          currentElements = buildFullElementIndex(host, descriptor, snapshot, config);
        } else if (descriptor !== undefined) {
          currentElements = buildFullElementIndex(host, descriptor, snapshot, config);
        }

        let grouped: ReturnType<typeof groupSvgWaapiElements> | undefined;
        if (
          config.animation?.enabled !== false &&
          config.animation?.snapshotAt === undefined &&
          sceneHasAnimations(snapshot.scene)
        ) {
          grouped = groupSvgWaapiElements(host, snapshot, currentElements);
          const transition = createSvgAnimationState(
            grouped,
            resolveCommitAnimationDiff(previousSnapshot, snapshot, patch, frame),
            previousAnimation,
            preserveAnimation,
            candidateAnimationCleanup,
          );
          animation = transition.state;
          animationTransition = transition;
        } else if (previousAnimation !== undefined) {
          animationTransition = Object.freeze({
            created: Object.freeze([]),
            retired: Object.freeze([
              ...(previousAnimation.root === undefined ? [] : [previousAnimation.root]),
              ...previousAnimation.bindings,
            ]),
          });
        }

        if (previousHydration !== undefined) {
          previousHydrationDisposeAttempted = true;
          previousHydration.dispose();
        }

        try {
          hydration = createSvgHydration(host, snapshot, config, currentElements, grouped);
        } catch (cause) {
          const setupFailure = recoverHydrationSetupFailure(cause);
          if (setupFailure !== undefined) {
            hydration = setupFailure.controller;
            throw setupFailure.cause;
          }

          throw cause;
        }

        for (const control of animationTransition?.retired ?? []) {
          const suspended = Object.freeze({ control, running: control.controls.running });
          suspendedAnimation.push(suspended);
          control.gate.enabled = false;
          control.suspend();
        }

        currentSnapshot = snapshot;
        currentHydration = hydration;
        currentAnimation = animation;
        currentOwnedAttributes = nextOwnedAttributes;
        currentOwnedStyles = nextOwnedStyles;
        currentAnimationConfig = config.animation;
        currentConfig = config;
        committed = true;
      },
      rollback: () => {
        rolledBack = true;
        runBestEffortCleanup([
          disposeCandidateHydration,
          ...(animationTransition?.created.map(control => () => control.controls.dispose()) ?? []),
          () => journal?.rollback(),
          ...suspendedAnimation.map(suspended => () => {
            suspended.control.gate.enabled = true;
            if (suspended.running) suspended.control.controls.play();
          }),
          () => {
            currentSnapshot = previousSnapshot;
            currentHydration = previousHydration;
            currentAnimation = previousAnimation;
            currentOwnedAttributes = previousOwnedAttributes;
            currentOwnedStyles = previousOwnedStyles;
            currentElements = previousElements;
            currentAnimationConfig = previousAnimationConfig;
            currentConfig = previousConfig;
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
              currentHydration = createSvgHydration(host, previousSnapshot, previousConfig, previousElements);
            } catch (cause) {
              const setupFailure = recoverHydrationSetupFailure(cause);
              if (setupFailure !== undefined) {
                currentHydration = setupFailure.controller;
                throw setupFailure.cause;
              }

              throw cause;
            }
          },
        ]);
      },
      dispose: () => {
        runBestEffortCleanup([
          ...(rolledBack
            ? [
                () => {
                  disposeCandidateHydration();
                },
              ]
            : []),
          ...(committed && !rolledBack
            ? (animationTransition?.retired.map(control => () => control.controls.dispose()) ?? [])
            : []),
        ]);
      },
    });
  };

  return defineBuiltinRenderer(
    {
      backend: 'svg',
      host,
      capability: 'entity',
      read: () => {
        if (currentSnapshot === undefined)
          throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG renderer is not committed');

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
            animation?.controls.dispose();
            if (currentAnimation === animation) currentAnimation = undefined;
          },
          () => candidateAnimationCleanup.disposePending(),
          () => {
            currentSnapshot = undefined;
            currentOwnedAttributes = new Set();
            currentOwnedStyles = new Set();
            currentElements = createSceneIdentityMap([]);
            currentAnimationConfig = undefined;
            currentConfig = undefined;
          },
        ]);
      },
    },
    (message, snapshot, config, mode, frame) =>
      prepare(message.kind === 'patch' ? message : undefined, snapshot, config, frame, mode),
  );
};
