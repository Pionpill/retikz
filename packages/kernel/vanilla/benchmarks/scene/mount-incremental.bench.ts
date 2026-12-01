import { defineSceneMounts } from '../../../_benchmarks/scene-lifecycle';
import { vanillaInputEntry, vanillaIrEntry } from './_entry';

defineSceneMounts('incremental', vanillaInputEntry);
defineSceneMounts('incremental', vanillaIrEntry);
