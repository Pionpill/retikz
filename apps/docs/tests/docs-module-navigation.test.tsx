// @vitest-environment jsdom

import type { FC, ReactNode } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { MemoryRouter, Outlet, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DocsHome } from '../src/app/home/DocsHome';
import { DocsModuleHome } from '../src/app/module/DocsModuleHome';
import { AppRoutes } from '../src/app/routes';
import { resolvePreviewResourceTarget } from '../src/modules/docs/components/component-preview/registry';
import { normalizeComponentPreviewFiles } from '../src/modules/docs/components/component-preview/utils/preview-files';
import * as landing from '../src/modules/docs/components/module-landing/ModuleLandingPage';
import { DOC_MODULE_IDS, isDocScopeId, modules } from '../src/modules/docs/data';
import { useDocModuleStore } from '../src/modules/docs/store';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { resolvedLanguage: 'zh' } }),
  initReactI18next: { type: '3rdParty', init: () => undefined },
}));

vi.mock('../src/app/AppLayout', () => ({
  AppLayout: () => <Outlet />,
}));

vi.mock('@/modules/docs/layout', () => ({
  DocLayout: () => <Outlet />,
  useDocLocation: () => null,
  DocPage: () => {
    const { pathname } = useLocation();
    return <div data-doc-page>{pathname}</div>;
  },
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const roots: Array<Root> = [];

const render = (node: ReactNode): HTMLElement => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push(root);
  act(() => root.render(node));

  return container;
};

const LocationProbe: FC = () => {
  const { pathname } = useLocation();
  return <output data-location>{pathname}</output>;
};

const renderRoutes = (initialEntry: string): HTMLElement =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AppRoutes />
      <LocationProbe />
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  useDocModuleStore.setState({ scope: 'home' });
});

afterEach(() => {
  roots.splice(0).forEach(root => act(() => root.unmount()));
  document.body.replaceChildren();
  localStorage.clear();
});

describe('文档模块导航域', () => {
  it('首页和模块主页的卡片在中英文均能解析到 demo 和源码', () => {
    const page = vi.spyOn(landing, 'ModuleLandingPage').mockReturnValue(null);
    try {
      render(
        <MemoryRouter>
          <DocsHome />
        </MemoryRouter>,
      );
      for (const moduleId of DOC_MODULE_IDS) {
        render(
          <MemoryRouter>
            <DocsModuleHome moduleId={moduleId} />
          </MemoryRouter>,
        );
      }
      expect(page).toHaveBeenCalledTimes(DOC_MODULE_IDS.length + 1);
      for (const [{ demos }] of page.mock.calls) {
        for (const { location, preview } of demos) {
          const files = normalizeComponentPreviewFiles(preview.files);
          for (const lang of ['zh', 'en']) {
            const target = resolvePreviewResourceTarget({
              ...files,
              segments: location,
              lang,
              controlsDisabled: false,
              controlName: null,
            });
            expect(target.status, `${lang}: ${target.key}`).toBe('loadable');
          }
        }
      }
    } finally {
      page.mockRestore();
    }
  });

  it('只暴露四个可切换模块，并将 About 排除在模块域之外', () => {
    expect(DOC_MODULE_IDS).toEqual(['kernel', 'library', 'schematic', 'viz']);
    expect(modules.map(module => module.id)).toEqual(DOC_MODULE_IDS);
    expect(modules).toHaveLength(DOC_MODULE_IDS.length);
  });

  it('允许切换 home 与真实模块 scope', () => {
    useDocModuleStore.getState().selectScope('viz');

    expect(useDocModuleStore.getState().scope).toBe('viz');

    useDocModuleStore.getState().selectScope('home');

    expect(useDocModuleStore.getState().scope).toBe('home');
  });

  it('首页展示 retikz 总定位、模块入口、Kernel 演示与底部署名', () => {
    const container = render(
      <MemoryRouter>
        <DocsHome />
      </MemoryRouter>,
    );

    expect(container.textContent).toContain('docs.homeTitle');
    expect(container.textContent).toContain('docs.homeDescription');
    expect(container.textContent).not.toContain('docs.homeDemosTitle');
    expect(container.textContent).not.toContain('docs.homeDemosDescription');
    expect(container.querySelector('[data-slot="module-landing-eyebrow"]')).toBeNull();
    expect(container.querySelector('[data-slot="module-landing-development-notice"]')).toBeNull();
    expect(container.querySelector('a[href="/kernel"]')).not.toBeNull();
    expect(container.querySelector('a[href="/library"]')).not.toBeNull();
    expect(container.querySelector('a[href="/schematic"]')).not.toBeNull();
    expect(container.querySelector('a[href="/viz"]')).not.toBeNull();
    expect(container.querySelector('a[href="/about/introduction"][data-variant="default"]')?.textContent).toBe(
      'docs.homeAbout',
    );
    expect(
      container.querySelector('[data-slot="module-landing-navigation"] [data-slot="button-group"]'),
    ).not.toBeNull();
    expect(
      container.querySelectorAll(
        '[data-slot="module-landing-navigation"] [data-slot="button-group"] [data-slot="button"]',
      ),
    ).toHaveLength(4);
    expect(
      container.querySelectorAll('[data-slot="module-landing-navigation"] [data-slot="tooltip-trigger"]'),
    ).toHaveLength(4);
    expect(container.querySelector('[data-slot="module-landing-navigation"]')?.textContent).not.toContain(
      'kernel.navigationDescription',
    );
    expect(container.querySelectorAll('[data-slot="module-landing-demo"]')).toHaveLength(14);
    expect(container.querySelector('[data-slot="module-landing-demo"] h3')).toBeNull();
    expect(container.querySelector('[data-slot="module-landing-demo"] > p')).toBeNull();
    expect(container.querySelector('footer')?.textContent).toContain('docs.homeFooterBuiltBy');
    expect(container.querySelector('footer')?.textContent).toContain('docs.homeFooterSourcePrefix');
    expect(container.querySelector('main > div > footer')).not.toBeNull();
  });

  it('模块主页展示模块定位、入口和代表性 Demo', () => {
    const container = render(
      <MemoryRouter>
        <DocsModuleHome moduleId="viz" />
      </MemoryRouter>,
    );

    expect(container.textContent).toContain('viz.homeTitle');
    expect(container.textContent).toContain('viz.homeDescription');
    expect(container.querySelector('[data-slot="module-landing-development-notice"]')).toBeNull();
    expect(container.querySelector('a[href="/viz/chart"]')).not.toBeNull();
    expect(container.querySelectorAll('[data-slot="module-landing-demo"]')).toHaveLength(14);
    expect(container.querySelector('aside')).toBeNull();
  });

  it('非法 scope 不是可恢复的文档 scope', async () => {
    localStorage.setItem('retikz-doc-scope', JSON.stringify({ state: { scope: 'about' }, version: 0 }));

    await useDocModuleStore.persist.rehydrate();

    expect(isDocScopeId('about')).toBe(false);
    expect(useDocModuleStore.getState().scope).toBe('home');
  });

  it('根路由按持久化 scope 选择首页或模块主页', () => {
    const home = renderRoutes('/');

    expect(home.textContent).toContain('docs.homeTitle');

    home.remove();
    useDocModuleStore.setState({ scope: 'viz' });

    const moduleHome = renderRoutes('/');

    expect(moduleHome.textContent).toContain('viz.homeDescription');
    expect(moduleHome.querySelector('[data-location]')?.textContent).toBe('/viz');
  });

  it('保留模块深链接与 About 现有入口，不被持久化 scope 改写', () => {
    useDocModuleStore.setState({ scope: 'kernel' });

    const deepLink = renderRoutes('/viz/chart/points/scatter');

    expect(deepLink.querySelector('[data-doc-page]')?.textContent).toBe('/viz/chart/points/scatter');

    deepLink.remove();
    const about = renderRoutes('/about/introduction');

    expect(about.querySelector('[data-doc-page]')?.textContent).toBe('/about/introduction');
    expect(useDocModuleStore.getState().scope).toBe('viz');

    about.remove();
    const aboutRoot = renderRoutes('/about');

    expect(aboutRoot.querySelector('[data-location]')?.textContent).toBe('/about/introduction');

    aboutRoot.remove();
    const aboutBlog = renderRoutes('/about/blog');

    expect(aboutBlog.querySelector('[data-location]')?.textContent).toBe('/about/blog/core-philosophy');
  });
});
