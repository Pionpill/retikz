import type { CompositeReplay } from '@retikz/core';
import { createContractViolationError, guardProviderOutput, resolveClip } from '@retikz/core';

import type { CompositeCompileOwner, CompositeReplayTransaction } from '../../runtime';
import { isCompositeOutputHandle } from './handle';
import type {
  CompositeExecutionContext,
  PreparedCompositeOutputs,
  PreparedReplay,
  PreparedRuntimeOutput,
} from './types';

/** 预检完整输出树并在成功后消费句柄 */
export const preflightCompositeOutputs = (
  execution: CompositeExecutionContext,
  outputs: ReadonlyArray<unknown>,
  owner: CompositeCompileOwner,
): PreparedCompositeOutputs => {
  const preparedOutputs = new Map<object, PreparedRuntimeOutput>();
  const preparedReplays = new Map<CompositeReplay, PreparedReplay>();
  const entriesToConsume: Array<{ used: boolean }> = [];
  const transactionsToConsume: Array<CompositeReplayTransaction> = [];

  const placements = new Set<{ used: boolean }>();
  const place = (placement: { used: boolean }) => {
    if (placement.used || placements.has(placement))
      throw createContractViolationError(owner.label + ' cannot place the same bound child more than once.');
    placements.add(placement);
  };

  const visitHandle = (handle: unknown): void => {
    if (handle === null || typeof handle !== 'object') {
      throw createContractViolationError(`${owner.label} received an invalid or forged output child.`);
    }

    const entry = execution.runtime.state.composite.outputChildren.get(handle);
    if (entry === undefined) {
      throw createContractViolationError(
        `${owner.label} received an output child that does not belong to this compile or was forged.`,
      );
    }

    if (entry.owner !== owner) {
      throw createContractViolationError(
        `${owner.label} received an output child that does not belong to this composite callback.`,
      );
    }

    if (entry.used) {
      throw createContractViolationError(`${owner.label} received an output child that was already consumed.`);
    }

    if (preparedOutputs.has(handle)) {
      throw createContractViolationError(`${owner.label} received the same output child more than once.`);
    }

    entriesToConsume.push(entry);
    if (entry.child.kind === 'bound') {
      place(entry.placement ?? entry);
      preparedOutputs.set(handle, { output: entry.child });
      return;
    }

    if (entry.child.kind === 'scope') {
      const { props } = entry.child;
      const clip = guardProviderOutput(owner.label, () => props.clip);
      const scopeClipPath =
        clip === undefined
          ? undefined
          : execution.runtime.state.workspace.clipRegistry.lower(
              resolveClip(clip, {
                clipRegistry: execution.runtime.context.registries.clipRegistry,
                irPath: ['clip'],
              }),
            );
      preparedOutputs.set(handle, {
        output: entry.child,
        ...(scopeClipPath === undefined ? {} : { scopeClipPath }),
      });

      for (const child of entry.child.children)
        if (isCompositeOutputHandle(execution.runtime, child)) visitHandle(child);

      return;
    }

    preparedOutputs.set(handle, { output: entry.child });
    const transaction = execution.runtime.state.composite.replayTransactions.get(entry.child.replay);
    if (transaction === undefined) {
      throw createContractViolationError(
        `${owner.label} received a replay token that does not belong to this compile or was forged.`,
      );
    }

    if (transaction.owner !== owner) {
      throw createContractViolationError(
        `${owner.label} received a replay token that does not belong to this composite callback.`,
      );
    }

    if (transaction.placement) place(transaction.placement);
    if (transaction.used) {
      throw createContractViolationError(
        `${transaction.owner.label} replay token may be placed at most once and was already replayed.`,
      );
    }

    if (preparedReplays.has(entry.child.replay)) {
      throw createContractViolationError(
        `${owner.label} received the same replay token more than once and it was already replayed.`,
      );
    }

    const wrapperClipPath =
      entry.child.wrapper?.clip === undefined
        ? undefined
        : execution.runtime.state.workspace.clipRegistry.lower(
            resolveClip(entry.child.wrapper.clip, {
              clipRegistry: execution.runtime.context.registries.clipRegistry,
              irPath: ['clip'],
            }),
          );
    preparedReplays.set(entry.child.replay, {
      transaction,
      ...(wrapperClipPath === undefined ? {} : { wrapperClipPath }),
    });
    transactionsToConsume.push(transaction);
  };

  for (const output of outputs) if (isCompositeOutputHandle(execution.runtime, output)) visitHandle(output);
  placements.forEach(placement => (placement.used = true));
  entriesToConsume.forEach(entry => (entry.used = true));
  transactionsToConsume.forEach(transaction => (transaction.used = true));

  return { outputs: preparedOutputs, replays: preparedReplays };
};
