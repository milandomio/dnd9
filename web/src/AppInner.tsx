/**
 * AppInner — shared route tree with synchronous imports.
 * Used by SSR (ssr.tsx) for server-side rendering.
 * Client entry (App.tsx) uses React.lazy for code splitting instead.
 */
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { useTheme } from './hooks/useTheme';
import HomePage from './pages/HomePage';
import ListPage from './pages/ListPage';
import DetailPage from './pages/DetailPage';
import LootdropDetailPage from './pages/LootdropDetailPage';
import QuestNPCPage from './pages/QuestNPCPage';
import QuestNPCDetailPage from './pages/QuestNPCDetailPage';
import DungeonModulesPage from './pages/DungeonModulesPage';
import DungeonModuleGroupPage from './pages/DungeonModuleGroupPage';
import DungeonModuleDetailPage from './pages/DungeonModuleDetailPage';
import DungeonShopsPage from './pages/DungeonShopsPage';
import DungeonShopDetailPage from './pages/DungeonShopDetailPage';
import LightsPage from './pages/LightsPage';
import DungeonTimerPage from './pages/DungeonTimerPage';
import CraftsPage from './pages/CraftsPage';
import NavBar from './components/NavBar';
import Disclaimer from './components/Disclaimer';
import Footer from './components/Footer';
import SWUpdateBanner from './components/SWUpdateBanner';
import OfflineDetector from './components/OfflineDetector';
import InstallPrompt from './components/InstallPrompt';
import { LanguageProvider } from './i18n/LanguageContext';
import { DEFAULT_LANG, isSupportedLang } from './i18n/locale';
import { useAntdLocale } from './i18n/antdLocale';
import type { ReactNode } from 'react';
import { useLocale } from './i18n/useLocale';

function AntdLocaleProvider({ children }: { children: ReactNode }) {
  const locale = useAntdLocale();
  return <ConfigProvider locale={locale}>{children}</ConfigProvider>;
}

/**
 * Paths without a supported lang prefix (e.g. /monsters/X/) would otherwise
 * match /:lang/:page with lang="monsters". Redirect before Routes match.
 */
function AppRoutes() {
  const location = useLocation();
  const pathSegments = location.pathname.split('/').filter(Boolean);
  const segment = pathSegments[0];

  if (segment === 'test') {
    const hasLegacyLang = isSupportedLang(pathSegments[1]);
    const lang = hasLegacyLang ? pathSegments[1] : DEFAULT_LANG;
    const routeParts = pathSegments.slice(hasLegacyLang ? 2 : 1);
    const trailingSlash = location.pathname.endsWith('/');
    const routeSuffix = routeParts.length
      ? `/${routeParts.join('/')}${trailingSlash ? '/' : ''}`
      : '/';
    return (
      <Navigate
        to={`/${lang}/test${routeSuffix}${location.search}${location.hash}`}
        replace
      />
    );
  }

  if (segment && !isSupportedLang(segment)) {
    return (
      <Navigate
        to={`/${DEFAULT_LANG}${location.pathname}${location.search}${location.hash}`}
        replace
      />
    );
  }
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/:lang" element={<HomePage />} />
      <Route path="/:lang/test" element={<HomePage />} />
      <Route path="/:lang/test/quest_npc" element={<QuestNPCPage />} />
      <Route
        path="/:lang/test/quest_npc/:npc_name"
        element={<QuestNPCDetailPage />}
      />
      <Route
        path="/:lang/test/dungeon_modules"
        element={<DungeonModulesPage />}
      />
      <Route
        path="/:lang/test/dungeon_modules/:group"
        element={<DungeonModuleGroupPage />}
      />
      <Route
        path="/:lang/test/dungeon_modules/:group/:name"
        element={<DungeonModuleDetailPage />}
      />
      <Route path="/:lang/test/lights" element={<LightsPage />} />
      <Route path="/:lang/test/dungeon_timer" element={<DungeonTimerPage />} />
      <Route path="/:lang/test/crafts" element={<CraftsPage />} />
      <Route path="/:lang/test/crafts/:merchant" element={<CraftsPage />} />
      <Route path="/:lang/test/dungeon_shops" element={<DungeonShopsPage />} />
      <Route
        path="/:lang/test/dungeon_shops/:region"
        element={<DungeonShopDetailPage />}
      />
      <Route
        path="/:lang/test/lootdrops/:name"
        element={<LootdropDetailPage />}
      />
      <Route path="/:lang/test/:page" element={<ListPage />} />
      <Route path="/:lang/test/:page/:name" element={<DetailPage />} />
      <Route path="/:lang/quest_npc" element={<QuestNPCPage />} />
      <Route
        path="/:lang/quest_npc/:npc_name"
        element={<QuestNPCDetailPage />}
      />
      <Route path="/:lang/dungeon_modules" element={<DungeonModulesPage />} />
      <Route
        path="/:lang/dungeon_modules/:group"
        element={<DungeonModuleGroupPage />}
      />
      <Route
        path="/:lang/dungeon_modules/:group/:name"
        element={<DungeonModuleDetailPage />}
      />
      <Route path="/:lang/lights" element={<LightsPage />} />
      <Route path="/:lang/dungeon_timer" element={<DungeonTimerPage />} />
      <Route path="/:lang/crafts" element={<CraftsPage />} />
      <Route path="/:lang/crafts/:merchant" element={<CraftsPage />} />
      <Route path="/:lang/dungeon_shops" element={<DungeonShopsPage />} />
      <Route
        path="/:lang/dungeon_shops/:region"
        element={<DungeonShopDetailPage />}
      />
      <Route path="/:lang/lootdrops/:name" element={<LootdropDetailPage />} />
      <Route path="/:lang/:page" element={<ListPage />} />
      <Route path="/:lang/:page/:name" element={<DetailPage />} />
    </Routes>
  );
}

/** Shared page content (routes only, no router wrapper). */
function LocalizedApp() {
  const { tokens } = useTheme();
  const { localeReady } = useLocale();

  return (
    <AntdLocaleProvider>
      <div
        style={{
          minHeight: '100vh',
          padding: '16px',
          background: tokens.bg,
          boxSizing: 'border-box',
          // --shell-max is the inner content width; add the 16px side padding
          // so the shell's outer box (and the navbar inside it) matches it.
          maxWidth: 'calc(var(--shell-max) + 32px)' as const,
          margin: '0 auto',
        }}
      >
        <SWUpdateBanner />
        <OfflineDetector />
        <InstallPrompt />
        <NavBar />
        <Disclaimer />
        <div aria-busy={!localeReady}>
          <AppRoutes />
        </div>
        <Footer />
      </div>
    </AntdLocaleProvider>
  );
}

export function AppInner() {
  return (
    <LanguageProvider>
      <LocalizedApp />
    </LanguageProvider>
  );
}
