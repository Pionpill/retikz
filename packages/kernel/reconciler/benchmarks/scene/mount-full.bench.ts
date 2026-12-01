import { defineSceneMounts } from '../../../_benchmarks/scene-lifecycle';
import { reconcilerEntry } from './_entry';

defineSceneMounts('full', reconcilerEntry);
