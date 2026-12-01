import { defineSceneUpdates } from '../../../_benchmarks/scene-lifecycle';
import { vanillaInputEntry, vanillaIrEntry } from './_entry';

defineSceneUpdates(vanillaIrEntry, {
  rootId: runtime => runtime.getScopeId([], runtime.current),
  update: (runtime, batch) => runtime.update(batch),
});
defineSceneUpdates(vanillaIrEntry);
defineSceneUpdates(vanillaInputEntry);
