// @vitest-environment jsdom
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PreviewControlStateContext } from '../src/modules/docs/components/component-preview/context';
import {
  buildPreviewControlDefaults,
  isPreviewControlVisible,
} from '../src/modules/docs/components/component-preview/controls';
import {
  controlModuleLoaders,
  demoModuleLoaders,
  resolveControlsKey,
  resolveDemoKey,
  resolvePreviewControlContract,
} from '../src/modules/docs/components/component-preview/registry';
import { PreviewThemeProvider } from '../src/modules/docs/components/component-preview/theme';
import type {
  ComponentPreviewDemoComponent,
  PreviewControlCondition,
  PreviewControlContract,
  PreviewControlField,
  PreviewControlValues,
} from '../src/modules/docs/components/component-preview/types';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type ControlledDemoLocator = Readonly<{
  id: string;
  controlsKey: string;
  demoKey: string;
}>;

type FieldCase = Readonly<{
  field: PreviewControlField;
  conditions: ReadonlyArray<PreviewControlCondition>;
}>;

/**
 * 归一化 React useId 派生的实例级资源前缀，保留同一文档内不同 Layout 之间的相对区分。
 */
const normalizeSvgInstanceIds = (markup: string): string => {
  const prefixes = new Map<string, string>();
  const alias = (raw: string): string => {
    const existing = prefixes.get(raw);
    if (existing !== undefined) return existing;
    const next = `ID${prefixes.size}`;
    prefixes.set(raw, next);
    return next;
  };

  return markup
    .replace(
      /\bretikz-(clip|paint|shadow)-([^-"\s)]+)-/g,
      (_match, kind: string, prefix: string) => `retikz-${kind}-${alias(prefix)}-`,
    )
    .replace(/\bretikz-([^-"\s)]+)-([kc]\d+)\b/g, (_match, prefix: string, suffix: string) => {
      return `retikz-${alias(prefix)}-${suffix}`;
    });
};

/** 规范化内联 style 声明顺序，忽略浏览器/jsdom removeProperty 残留的空 style=""。 */
const normalizeStyleValue = (raw: string): string | undefined => {
  const declarations = raw
    .split(';')
    .map(part => part.trim())
    .filter(Boolean)
    .sort();
  return declarations.length === 0 ? undefined : declarations.join('; ');
};

/** 序列化 DOM 子树：保持渲染节点顺序与文本不变，规范化属性、内联样式与无序 <defs> 子项顺序。 */
const serializeCanonicalDom = (container: HTMLElement): string => {
  const serializeNode = (node: Node): string => {
    if (node.nodeType === node.TEXT_NODE) return node.textContent ?? '';
    if (node.nodeType !== node.ELEMENT_NODE) return '';
    const element = node as Element;
    const attrs: Array<string> = [];
    for (const name of element.getAttributeNames().sort()) {
      const rawValue = element.getAttribute(name);
      if (rawValue === null) continue;
      if (name === 'style') {
        const normalized = normalizeStyleValue(rawValue);
        if (normalized !== undefined) attrs.push(`style=${JSON.stringify(normalized)}`);
        continue;
      }
      attrs.push(`${name}=${JSON.stringify(rawValue)}`);
    }
    const open = attrs.length === 0 ? `<${element.tagName}>` : `<${element.tagName} ${attrs.join(' ')}>`;
    const serializedChildren = Array.from(element.childNodes, serializeNode);
    if (element.localName === 'defs') serializedChildren.sort();
    return `${open}${serializedChildren.join('')}</${element.tagName}>`;
  };

  return normalizeSvgInstanceIds(Array.from(container.childNodes, serializeNode).join(''));
};

/** 按文件名索引收集全部可控 demo 定位器；模块按需在各自用例内加载，确保 `-t` 局部巡检秒级完成。 */
const collectControlledDemoLocators = (): Array<ControlledDemoLocator> => {
  const seen = new Set<string>();
  const locators: Array<ControlledDemoLocator> = [];

  for (const key of Object.keys(controlModuleLoaders).sort()) {
    const match = /^\.\.\/\.\.\/contents\/(.+)\/([^/]+?)(?:\.(zh|en))?\.controls\.ts$/.exec(key);
    if (!match) continue;
    const segments = match[1].split('/');
    const name = match[2];
    const id = `${segments.join('/')}/${name}`;
    if (seen.has(id)) continue;
    const controlsKey = resolveControlsKey(segments, name, 'zh');
    const demoKey = resolveDemoKey(segments, name, 'zh');
    if (controlModuleLoaders[controlsKey] === undefined || demoModuleLoaders[demoKey] === undefined) continue;
    seen.add(id);
    locators.push({ id, controlsKey, demoKey });
  }

  return locators;
};

/** 提取控件定义中所有可写字段及其生效所需的显示条件链。 */
const collectFieldCases = (contract: PreviewControlContract): Array<FieldCase> => {
  const { controls } = contract;
  if (controls.presentation === 'overlay') {
    return controls.controls.map(field => ({
      field,
      conditions: field.visibleWhen === undefined ? [] : [field.visibleWhen],
    }));
  }

  const cases: Array<FieldCase> = [];
  for (const section of controls.sections) {
    for (const item of section.controls) {
      if (item.kind === 'table') continue;
      const conditions: Array<PreviewControlCondition> = [];
      if (section.visibleWhen !== undefined) conditions.push(section.visibleWhen);
      if (item.visibleWhen !== undefined) conditions.push(item.visibleWhen);
      cases.push({ field: item, conditions });
    }
  }
  return cases;
};

/** 构造使目标字段可见的基线值列表：优先 canonicalValues，其次声明了合法状态的 presets。 */
const resolveBaselinesForField = (
  contract: PreviewControlContract,
  canonicalValues: Readonly<PreviewControlValues>,
  conditions: ReadonlyArray<PreviewControlCondition>,
): Array<PreviewControlValues> => {
  const applyConditions = (seed: Readonly<PreviewControlValues>): PreviewControlValues | undefined => {
    const candidate: PreviewControlValues = { ...seed };
    for (const condition of conditions) {
      if (isPreviewControlVisible(condition, candidate)) continue;
      if (condition.oneOf.length === 0) return undefined;
      candidate[condition.controlId] = condition.oneOf[0];
    }
    return conditions.every(condition => isPreviewControlVisible(condition, candidate)) ? candidate : undefined;
  };

  const results: Array<PreviewControlValues> = [];
  const seen = new Set<string>();
  const pushUnique = (value: PreviewControlValues | undefined) => {
    if (value === undefined) return;
    const key = JSON.stringify(value);
    if (seen.has(key)) return;
    seen.add(key);
    results.push(value);
  };

  pushUnique(applyConditions(canonicalValues));
  for (const preset of contract.presets ?? []) {
    const merged: PreviewControlValues = { ...canonicalValues, ...preset.values };
    if (conditions.every(condition => isPreviewControlVisible(condition, merged))) {
      pushUnique(merged);
    }
  }
  return results;
};

/** 为指定控件构造若干合法且不同于当前值的候选变更值（覆盖边界与邻近步进）。 */
const candidateValuesForField = (
  field: PreviewControlField,
  current: PreviewControlValues[string],
): Array<PreviewControlValues[string]> => {
  switch (field.kind) {
    case 'select':
      return field.options.filter(option => option.value !== current).map(option => option.value);
    case 'switch':
      return [!(typeof current === 'boolean' ? current : field.defaultValue)];
    case 'color': {
      const normalized = typeof current === 'string' ? current.toLowerCase() : '';
      return [normalized === '#ef4444' ? '#0ea5e9' : '#ef4444'];
    }
    case 'number':
    case 'range': {
      const base = typeof current === 'number' ? current : field.defaultValue;
      const step = field.step ?? 1;
      const raw: Array<number> = [];
      if (field.min !== undefined) raw.push(field.min);
      if (field.max !== undefined) raw.push(field.max);
      const up = Number((base + step).toFixed(6));
      if (field.max === undefined || up <= field.max) raw.push(up);
      const down = Number((base - step).toFixed(6));
      if (field.min === undefined || down >= field.min) raw.push(down);
      return Array.from(new Set(raw.filter(value => value !== base)));
    }
    case 'point': {
      const [x, y] = Array.isArray(current) ? current : field.defaultValue;
      const step = field.step ?? 1;
      const nextX = x + step <= field.max[0] ? Number((x + step).toFixed(6)) : Number((x - step).toFixed(6));
      const nextY = y + step <= field.max[1] ? Number((y + step).toFixed(6)) : Number((y - step).toFixed(6));
      const candidates: Array<[number, number]> = [];
      if (nextX !== x || nextY !== y) candidates.push([nextX, nextY]);
      if (field.min[0] !== x || field.min[1] !== y) candidates.push([field.min[0], field.min[1]]);
      if (field.max[0] !== x || field.max[1] !== y) candidates.push([field.max[0], field.max[1]]);
      return candidates;
    }
    case 'text': {
      const base = typeof current === 'string' ? current : field.defaultValue;
      return [base.length > 0 ? `${base} *` : 'Sample'];
    }
  }
};

/** 仅当首帧是异步加载占位（例如 MathJax 空 SVG）时，等待微任务与短定时器稳定。 */
const waitForAsyncContentIfEmpty = async (container: HTMLElement): Promise<void> => {
  const hasVisibleGraphic = () => {
    const svg = container.querySelector('svg');
    return svg !== null && svg.children.length > 0;
  };
  if (hasVisibleGraphic()) return;
  for (let attempt = 0; attempt < 20 && !hasVisibleGraphic(); attempt += 1) {
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 25));
    });
  }
};

/** 挂载可控 demo 并支持在同一 React root 上触发增量更新（含 useEffect、state 刷新与可选异步内容就绪）。 */
const mountControlledDemo = async (
  Demo: ComponentPreviewDemoComponent,
  canonicalValues: Readonly<PreviewControlValues>,
  initialValues: Readonly<PreviewControlValues>,
) => {
  const container = document.createElement('div');
  const root = createRoot(container);
  const render = async (values: Readonly<PreviewControlValues>): Promise<string> => {
    await act(async () => {
      root.render(
        createElement(
          PreviewThemeProvider,
          null,
          createElement(
            PreviewControlStateContext.Provider,
            {
              value: {
                canonicalValues: { ...canonicalValues },
                values: { ...values },
                setValue: () => undefined,
                applyValues: () => undefined,
                reset: () => undefined,
              },
            },
            createElement(Demo, { lang: 'zh' }),
          ),
        ),
      );
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    await waitForAsyncContentIfEmpty(container);
    return serializeCanonicalDom(container);
  };

  return {
    initialMarkup: await render(initialValues),
    update: render,
    unmount: () => {
      act(() => {
        root.unmount();
      });
    },
  };
};

const firstDiffExcerpt = (actual: string, expected: string): string => {
  let index = 0;
  while (index < actual.length && index < expected.length && actual[index] === expected[index]) index += 1;
  const start = Math.max(0, index - 40);
  return `@${index} actual=${JSON.stringify(actual.slice(start, index + 80))} expected=${JSON.stringify(expected.slice(start, index + 80))}`;
};

const controlledDemos = collectControlledDemoLocators();

/** 有意展示跨更新累计计数（与单次全新挂载天然不同）的演示白名单，仅跳过增量全量字面等价，仍检验生效性与无报错。 */
const STATEFUL_INCREMENTAL_DEMOS = new Set<string>(['viz/data/transform/computation/external-execution']);

describe('可控 Demo 控件生效性与增量等价性巡检', () => {
  const originalGetContext = HTMLCanvasElement.prototype.getContext;

  beforeAll(() => {
    // jsdom 未实现 Canvas 2D，直接返回 null 让文本测量静默走 fallback，避免输出海量 not-implemented 栈
    HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterAll(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
  });

  it('能发现受测可控 demo 集合', () => {
    expect(controlledDemos.length).toBeGreaterThan(20);
  });

  for (const locator of controlledDemos) {
    it(`${locator.id}：每个可见控件的增量更新均生效且与全量挂载等价`, async () => {
      const controlMod = await controlModuleLoaders[locator.controlsKey]?.();
      const contract = resolvePreviewControlContract(controlMod, 'zh');
      if (contract === undefined) return;
      const demoMod = await demoModuleLoaders[locator.demoKey]?.();
      const Demo = demoMod?.default;
      expect(Demo).toBeDefined();
      if (Demo === undefined) return;

      const defaults = buildPreviewControlDefaults(contract.controls);
      const canonicalValues: PreviewControlValues = { ...defaults, ...contract.canonicalValues };
      const fieldCases = collectFieldCases(contract);
      const noEffect: Array<string> = [];
      const incrementalMismatch: Array<string> = [];
      const mismatchedFields = new Set<string>();

      for (const { field, conditions } of fieldCases) {
        const baselines = resolveBaselinesForField(contract, canonicalValues, conditions);
        if (baselines.length === 0) continue;

        let hadEffect = false;
        for (const baseline of baselines) {
          const candidates = candidateValuesForField(field, baseline[field.id]);
          for (const nextValue of candidates) {
            const nextValues: PreviewControlValues = { ...baseline, [field.id]: nextValue };

            const mounted = await mountControlledDemo(Demo, canonicalValues, baseline);
            let updatedMarkup: string;
            try {
              updatedMarkup = await mounted.update(nextValues);
            } finally {
              mounted.unmount();
            }

            const fresh = await mountControlledDemo(Demo, canonicalValues, nextValues);
            const freshMarkup = fresh.initialMarkup;
            fresh.unmount();

            if (
              !STATEFUL_INCREMENTAL_DEMOS.has(locator.id) &&
              !mismatchedFields.has(field.id) &&
              updatedMarkup !== freshMarkup
            ) {
              mismatchedFields.add(field.id);
              incrementalMismatch.push(
                `${field.id}: ${JSON.stringify(baseline[field.id])} -> ${JSON.stringify(nextValue)} (${firstDiffExcerpt(updatedMarkup, freshMarkup)})`,
              );
            }
            if (updatedMarkup !== mounted.initialMarkup) {
              hadEffect = true;
              break;
            }
          }
          if (hadEffect) break;
        }

        if (!hadEffect) {
          noEffect.push(`${field.id}: baseline=${JSON.stringify(baselines[0][field.id])}`);
        }
      }

      expect({ incrementalMismatch, noEffect }).toEqual({ incrementalMismatch: [], noEffect: [] });
    });
  }
});
