import { defineSceneMounts } from '../../../_benchmarks/scene-lifecycle';
import { vanillaInputEntry, vanillaIrEntry } from './_entry';

defineSceneMounts('full', vanillaInputEntry);
defineSceneMounts('full', vanillaIrEntry);
