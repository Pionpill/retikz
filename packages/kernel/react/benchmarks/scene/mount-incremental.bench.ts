import { defineSceneMounts } from '../../../_benchmarks/scene-lifecycle';
import { reactEntry } from './_entry';

defineSceneMounts('incremental', reactEntry);
