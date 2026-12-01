import { defineSceneUpdates } from '../../../_benchmarks/scene-lifecycle';
import { reconcilerEntry } from './_entry';

defineSceneUpdates(reconcilerEntry, {
  rootId: session => session.getScopeId(),
  update: (session, batch) => session.update(batch),
});
defineSceneUpdates(reconcilerEntry);
