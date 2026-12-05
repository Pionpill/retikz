// @vitest-environment jsdom

import type { FC } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { definePreviewControls } from '../../src/modules/docs/components/component-preview';
import { ComponentPreviewCard } from '../../src/modules/docs/components/component-preview/ComponentPreviewCard';
import type { ComponentPreviewDialogProps } from '../../src/modules/docs/components/component-preview/ComponentPreviewDialog';
import type * as DocsStore from '../../src/modules/docs/store';

const dialogCapture = vi.hoisted(() => ({ props: [] as Array<ComponentPreviewDialogProps> }));

vi.mock('../../src/modules/docs/components/component-preview/ComponentPreviewDialog', () => ({
  ComponentPreviewDialog: (props: ComponentPreviewDialogProps) => {
    dialogCapture.props.push(props);
    return (
      <button type="button" aria-label="Mock dialog close" onClick={props.onClose}>
        Close
      </button>
    );
  },
}));

vi.mock('../../src/modules/docs/store', async importOriginal => {
  const actual = await importOriginal<typeof DocsStore>();
  const state = {
    hideCode: false,
    isExpand: false,
    rendererMode: 'svg',
    dragEnabled: false,
    themeMode: 'inherit',
    controlPanelDefaultOpen: true,
  };

  return {
    ...actual,
    useComponentPreviewStore: Object.assign((selector: (snapshot: typeof state) => unknown) => selector(state), {
      getState: () => state,
    }),
  };
});

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const Demo: FC = () => null;

const panelDefinition = definePreviewControls({
  presentation: 'panel',
  sections: [
    {
      controls: [{ kind: 'text', id: 'text', label: 'Text', defaultValue: 'Node' }],
    },
  ],
});

afterEach(() => {
  dialogCapture.props.length = 0;
  document.body.replaceChildren();
});

describe('ComponentPreviewCard 对话框边界', () => {
  it('正文 Card 使用 compact 属性字段', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <ComponentPreviewCard name="compact-controls" Component={Demo} controlDefinition={panelDefinition} />,
      );
    });

    expect(container.querySelector('aside')?.getAttribute('data-density')).toBe('compact');

    act(() => root.unmount());
  });

  it('单预览可覆盖全局属性面板默认打开状态', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <ComponentPreviewCard
          name="collapsed-controls"
          Component={Demo}
          controlDefinition={panelDefinition}
          controlPanelDefaultOpen={false}
        />,
      );
    });

    expect(container.querySelector('aside')).toBeNull();
    expect(container.querySelector('button[aria-label="Open controls panel"]')).not.toBeNull();

    act(() => root.unmount());
  });

  it('带属性面板的 Card 保留显式 xs 尺寸', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <ComponentPreviewCard
          name="minimum-panel-size"
          Component={Demo}
          size="xs"
          controlDefinition={panelDefinition}
        />,
      );
    });

    const workspace = container.querySelector('[data-slot="preview-workspace"]');

    expect(workspace?.classList.contains('h-30')).toBe(true);
    expect(workspace?.classList.contains('h-54')).toBe(false);
    expect(container.querySelector('button[aria-label="Preview size xs"]')?.getAttribute('data-state')).toBe('on');

    act(() => root.unmount());
  });

  it('正文预览卡由自身提供外框', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(<ComponentPreviewCard name="preview-frame" Component={Demo} />);
    });

    expect(container.querySelector('[data-slot="component-preview-frame"]')?.classList.contains('border')).toBe(true);

    act(() => root.unmount());
  });

  it('正文预览卡悬浮时显示左下角工具按钮', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(<ComponentPreviewCard name="bottom-start-tools" Component={Demo} />);
    });

    expect(container.querySelector('.bottom-2.left-2')).not.toBeNull();

    act(() => root.unmount());
  });

  it('可为模块首页隐藏左下角工具按钮', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <ComponentPreviewCard name="no-bottom-start-tools" Component={Demo} showBottomStartControls={false} />,
      );
    });

    expect(container.querySelector('.bottom-2.left-2')).toBeNull();

    act(() => root.unmount());
  });

  it('将 previewClassName 合并到 inline 预览容器', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <ComponentPreviewCard name="preview-class-name" Component={Demo} previewClassName="card-preview-class" />,
      );
    });

    expect(container.querySelector('.card-preview-class')).not.toBeNull();
    expect(container.querySelector('[data-slot="preview-workspace"]')?.classList.contains('h-54')).toBe(true);
    expect(container.querySelector('.card-preview-class')?.classList.contains('h-full')).toBe(true);
    expect(container.querySelector('[data-slot="preview-context-bar"]')).toBeNull();

    act(() => root.unmount());
  });

  it('卡片局部 size 改动后仍把原始 size 作为 dialog initialSize', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(<ComponentPreviewCard name="original-size" Component={Demo} size="sm" />);
    });
    const sizeButton = container.querySelector<HTMLButtonElement>('button[aria-label="Preview size xl"]');

    expect(sizeButton).not.toBeNull();
    expect(sizeButton!.getAttribute('data-state')).toBe('off');

    act(() => sizeButton!.click());

    expect(sizeButton!.getAttribute('data-state')).toBe('on');

    const maximizeButton = container.querySelector<HTMLButtonElement>('button[aria-label="Maximize"]');

    expect(maximizeButton).not.toBeNull();

    act(() => maximizeButton!.click());

    expect(dialogCapture.props).toHaveLength(1);
    expect(dialogCapture.props[0].initialSize).toBe('sm');

    act(() => root.unmount());
  });

  it('Card 与 Dialog 共享局部预览主题', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <ComponentPreviewCard
          name="shared-theme"
          Component={Demo}
          source={{ react: { files: [{ filename: 'demo.tsx', code: 'export default null', lang: 'tsx' }] } }}
        />,
      );
    });

    const darkTheme = container.querySelector<HTMLButtonElement>('button[aria-label="Preview theme dark"]');

    expect(darkTheme).not.toBeNull();

    act(() => darkTheme?.click());

    const maximizeButton = container.querySelector<HTMLButtonElement>('button[aria-label="Maximize"]');
    act(() => maximizeButton?.click());

    expect(dialogCapture.props.at(-1)?.themeMode).toBe('dark');

    act(() => root.unmount());
  });

  it('simple 模式无边框、默认隐藏源码并按图自然高度展示，仅在左下角保留源码、问号、下载与放大操作', () => {
    const onSourceRequested = vi.fn();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <ComponentPreviewCard
          mode="simple"
          name="simple-figure"
          Component={Demo}
          size="xl"
          figureType="code"
          onSourceRequested={onSourceRequested}
          source={{ react: { files: [{ filename: 'demo.tsx', code: 'export default null', lang: 'tsx' }] } }}
        />,
      );
    });

    const frame = container.querySelector('[data-slot="component-preview-frame"]');
    const workspace = container.querySelector('[data-slot="preview-workspace"]');
    const previewPanel = container.querySelector('.group\\/preview');
    const bottomStart = container.querySelector('.bottom-2.left-2');

    expect(frame?.getAttribute('data-preview-mode')).toBe('simple');
    expect(frame?.classList.contains('border')).toBe(false);
    expect(workspace?.classList.contains('h-94')).toBe(false);
    expect(workspace?.classList.contains('h-54')).toBe(false);
    expect(previewPanel?.classList.contains('p-5')).toBe(false);
    expect(container.querySelector('[data-slot="preview-context-bar"]')).toBeNull();
    expect(container.querySelector('.bottom-2.right-2')).toBeNull();
    expect(bottomStart).not.toBeNull();
    expect(bottomStart?.querySelector('button[aria-label="Show code"]')).not.toBeNull();
    expect(bottomStart?.querySelector('button[aria-label="代码结构图说明"]')).not.toBeNull();
    expect(bottomStart?.querySelector('button[aria-label="Download SVG"]')).not.toBeNull();
    expect(bottomStart?.querySelector('button[aria-label="Maximize"]')).not.toBeNull();
    expect(container.querySelector('button[aria-label="Zoom in"]')).toBeNull();
    expect(container.querySelector('button[aria-label="Zoom out"]')).toBeNull();
    expect(container.querySelector('button[aria-label="Preview size md"]')).toBeNull();
    expect(onSourceRequested).not.toHaveBeenCalled();

    const showCodeButton = bottomStart?.querySelector<HTMLButtonElement>('button[aria-label="Show code"]');
    act(() => showCodeButton?.click());

    expect(onSourceRequested).toHaveBeenCalledTimes(1);
    expect(bottomStart?.querySelector('button[aria-label="Show code"]')).toBeNull();
    expect(bottomStart?.querySelector('button[aria-label="代码结构图说明"]')).not.toBeNull();
    expect(bottomStart?.querySelector('button[aria-label="Download SVG"]')).not.toBeNull();
    expect(bottomStart?.querySelector('button[aria-label="Maximize"]')).not.toBeNull();

    const maximizeButton = bottomStart?.querySelector<HTMLButtonElement>('button[aria-label="Maximize"]');
    act(() => maximizeButton?.click());

    expect(dialogCapture.props).toHaveLength(1);
    expect(dialogCapture.props[0].mode).toBe('default');
    expect(dialogCapture.props[0].figureType).toBe('code');
    expect(dialogCapture.props[0].showContextBar).toBe(true);

    act(() => root.unmount());
  });
});
