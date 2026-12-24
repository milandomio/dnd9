import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import type { IndexEntry } from '../types/data';
import { useDataVersion } from '../hooks/useDataVersion';
import { dataUrl, getSiteProfile } from '../utils/dataUrl';
import { useSSRData } from '../context/SSRDataContext';
import { useTheme } from '../hooks/useTheme';
import { useLocale } from '../i18n/useLocale';
import { useLanguage, withLangPrefix } from '../i18n/LanguageContext';
import { ssrLocalizedTitle } from '../i18n/ssrTitle';
import { localizedSeoDescription } from '../i18n/seo';

type CardTheme = {
  border: string;
  hoverBg: string;
  hoverBgLight: string;
  icon: string;
  titleColor: string;
  titleColorLight: string;
};

const CARD_THEME: Record<string, CardTheme> = {
  items: {
    border: '#4CAF50',
    hoverBg: 'linear-gradient(145deg, #2a4a2a, #3a5a3a)',
    hoverBgLight: 'linear-gradient(145deg, #e8f5e9, #c8e6c9)',
    icon: '📦',
    titleColor: '#fff',
    titleColorLight: '#2e7d32',
  },
  monsters: {
    border: '#FF6600',
    hoverBg: 'linear-gradient(145deg, #4a3a2a, #5a4a3a)',
    hoverBgLight: 'linear-gradient(145deg, #fff3e0, #ffe0b2)',
    icon: '👹',
    titleColor: '#fff',
    titleColorLight: '#e65100',
  },
  props: {
    border: '#9C27B0',
    hoverBg: 'linear-gradient(145deg, #3a2a4a, #4a3a5a)',
    hoverBgLight: 'linear-gradient(145deg, #f3e5f5, #e1bee7)',
    icon: '🏛️',
    titleColor: '#CE93D8',
    titleColorLight: '#7b1fa2',
  },
  lootdrops: {
    border: '#2196F3',
    hoverBg: 'linear-gradient(145deg, #2a3a4a, #3a4a5a)',
    hoverBgLight: 'linear-gradient(145deg, #e3f2fd, #bbdefb)',
    icon: '💎',
    titleColor: '#fff',
    titleColorLight: '#1565c0',
  },
  quest_npc: {
    border: '#FFC107',
    hoverBg: 'linear-gradient(145deg, #4a4a2a, #5a5a3a)',
    hoverBgLight: 'linear-gradient(145deg, #fff8e1, #ffecb3)',
    icon: '🗡️',
    titleColor: '#FFD54F',
    titleColorLight: '#f57f17',
  },
  dungeon_modules: {
    border: '#8BC34A',
    hoverBg: 'linear-gradient(145deg, #2a4a3a, #3a5a4a)',
    hoverBgLight: 'linear-gradient(145deg, #f1f8e9, #dcedc8)',
    icon: '🧩',
    titleColor: '#AED581',
    titleColorLight: '#558b2f',
  },
  dungeon_shops: {
    border: '#FF9800',
    hoverBg: 'linear-gradient(145deg, #4a3a2a, #5a4a3a)',
    hoverBgLight: 'linear-gradient(145deg, #fff3e0, #ffe0b2)',
    icon: '🏪',
    titleColor: '#FFB74D',
    titleColorLight: '#ef6c00',
  },
  lights: {
    border: '#FFD54F',
    hoverBg: 'linear-gradient(145deg, #4a4a2a, #5a5a3a)',
    hoverBgLight: 'linear-gradient(145deg, #fffde7, #fff9c4)',
    icon: '🏮',
    titleColor: '#FFE082',
    titleColorLight: '#f9a825',
  },
  dungeon_timer: {
    border: '#4DB6AC',
    hoverBg: 'linear-gradient(145deg, #2a4a4a, #3a5a5a)',
    hoverBgLight: 'linear-gradient(145deg, #e0f2f1, #b2dfdb)',
    icon: '⏳',
    titleColor: '#80CBC4',
    titleColorLight: '#00695c',
  },
  crafts: {
    border: '#8D6E63',
    hoverBg: 'linear-gradient(145deg, #40342c, #52443a)',
    hoverBgLight: 'linear-gradient(145deg, #f5efe9, #eadfd5)',
    icon: '⚒️',
    titleColor: '#D7CCC8',
    titleColorLight: '#5d4037',
  },
};

const DEFAULT_THEME: CardTheme = {
  border: '#555',
  hoverBg: 'linear-gradient(145deg, #3a3a3a, #444)',
  hoverBgLight: 'linear-gradient(145deg, #e0e0e0, #d0d0d0)',
  icon: '📄',
  titleColor: '#fff',
  titleColorLight: '#333',
};

const CARD_GRID_STYLE = {
  display: 'grid',
  gridTemplateColumns: 'repeat(4, 1fr)',
  gap: 14,
} as const;

const TEST_SERVER_LABELS: Record<string, string> = {
  'zh-Hans': '测试服',
  'zh-Hant': '測試服',
  en: 'Test Server',
  de: 'Testserver',
  es: 'Servidor de prueba',
  fr: 'Serveur de test',
  ja: 'テストサーバー',
  ko: '테스트 서버',
  'pt-BR': 'Servidor de teste',
  ru: 'Тестовый сервер',
};

export default function HomePage() {
  const ssrData = useSSRData<IndexEntry[]>('home');
  const [data, setData] = useState<IndexEntry[]>(ssrData || []);
  const { tokens, dark } = useTheme();
  const dataVersion = useDataVersion();
  const { ut, dict } = useLocale();
  const { lang } = useLanguage();
  const homeDescription = ut('ui.home.description');
  const description = localizedSeoDescription(lang, dict, 'home');
  const homeKeywords = `${ut('ui.seo.keywords')},dnd闪电指南`;

  useEffect(() => {
    if (ssrData) return;
    if (!dataVersion) return;
    fetch(dataUrl(dataVersion, '/data/json/index.json'))
      .then((r) => r.json())
      .then(setData)
      .catch(console.error);
  }, [ssrData, dataVersion]);

  const entries = data.filter((e) => !('_comment' in e));
  const showTestServer =
    Boolean(import.meta.env.VITE_TEST_DATA_VERSION) &&
    getSiteProfile() === 'live';
  const testServerLabel = TEST_SERVER_LABELS[lang] ?? TEST_SERVER_LABELS.en;

  const renderCard = (entry: IndexEntry) => {
    const t = CARD_THEME[entry.page] ?? DEFAULT_THEME;
    return (
      <Link
        key={entry.page}
        to={withLangPrefix(`/${lang}/${entry.page}/`, lang)}
        style={{
          textDecoration: 'none',
          display: 'block',
          background: `linear-gradient(145deg, ${tokens.surface}, ${tokens.card})`,
          border: `2px solid ${t.border}`,
          borderRadius: 16,
          padding: '18px 16px',
          textAlign: 'center',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: `0 4px 6px ${tokens.darkShadow}`,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = dark ? t.hoverBg : t.hoverBgLight;
          e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
          e.currentTarget.style.boxShadow = `0 12px 24px ${tokens.deepShadow}`;
          const cc = e.currentTarget.children[2] as HTMLElement;
          if (cc) cc.style.color = dark ? t.titleColor : t.titleColorLight;
        }}
        onMouseLeave={(e) => {
          const defBg = `linear-gradient(145deg, ${tokens.surface}, ${tokens.card})`;
          e.currentTarget.style.background = defBg;
          e.currentTarget.style.transform = 'none';
          e.currentTarget.style.boxShadow = `0 4px 6px ${tokens.darkShadow}`;
          const cc = e.currentTarget.children[2] as HTMLElement;
          if (cc) cc.style.color = dark ? t.titleColor : t.titleColorLight;
        }}
      >
        <div
          style={{
            fontSize: 50,
            marginBottom: 4,
            filter: `drop-shadow(0 0 8px ${t.border})`,
          }}
        >
          {t.icon}
        </div>
        <div
          style={{
            color: tokens.text,
            fontSize: 20,
            fontWeight: 'bold',
            marginBottom: 2,
          }}
        >
          【{ut(`ui.home.card_labels.${entry.page}`)}】
        </div>
        <div style={{ color: t.titleColor, fontSize: 13 }}>
          {entry.page === 'dungeon_timer'
            ? ut('ui.timer.card_subtitle')
            : entry.page === 'quest_npc'
              ? ut('ui.home.quest_count').replace(
                  '{count}',
                  String(entry.count)
                )
              : ut('ui.home.card_subtitle')
                  .replace('{label}', ut(`ui.home.card_labels.${entry.page}`))
                  .replace('{count}', String(entry.count))}
        </div>
        <div style={{ color: tokens.muted, fontSize: 12, marginTop: 2 }}>
          {entry.page === 'items' && ut('ui.home.view_items')}
          {entry.page === 'monsters' && ut('ui.home.view_monsters')}
          {entry.page === 'props' && ut('ui.home.view_props')}
          {entry.page === 'lootdrops' && ut('ui.home.view_lootdrops')}
          {entry.page === 'quest_npc' && ut('ui.home.view_quest_npc')}
          {entry.page === 'dungeon_modules' &&
            ut('ui.home.view_dungeon_modules')}
          {entry.page === 'dungeon_shops' && ut('ui.home.view_dungeon_shops')}
          {entry.page === 'lights' && ut('ui.home.view_lights')}
          {entry.page === 'crafts' && ut('ui.home.view_crafts')}
          {entry.page === 'dungeon_timer' && ut('ui.home.view_dungeon_timer')}
        </div>
      </Link>
    );
  };

  return (
    <div style={{ maxWidth: 'var(--shell-max)' as const, margin: '0 auto' }}>
      <Helmet>
        <title>
          {ssrLocalizedTitle() ?? `${ut('ui.brand.name')} | ${homeDescription}`}
        </title>
        <meta name="description" content={description} />
        <meta name="keywords" content={homeKeywords} />
        <meta
          property="og:title"
          content={`${ut('ui.brand.name')} - ${homeDescription}`}
        />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
      </Helmet>
      <div style={CARD_GRID_STYLE}>
        {showTestServer && (
          <Link
            data-testid="test-site-link"
            to={`/${lang}/test/`}
            aria-label={testServerLabel}
            style={{
              textDecoration: 'none',
              display: 'block',
              background: tokens.surface,
              border: '2px solid #1677ff',
              borderRadius: 16,
              padding: '18px 16px',
              textAlign: 'center',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: `0 4px 6px ${tokens.darkShadow}`,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = dark
                ? 'linear-gradient(145deg, #17345f, #254b7b)'
                : 'linear-gradient(145deg, #e6f4ff, #cfe8ff)';
              e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
              e.currentTarget.style.boxShadow = `0 12px 24px ${tokens.deepShadow}`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = tokens.surface;
              e.currentTarget.style.transform = 'none';
              e.currentTarget.style.boxShadow = `0 4px 6px ${tokens.darkShadow}`;
            }}
          >
            <div
              aria-hidden="true"
              style={{
                height: 54,
                display: 'grid',
                placeItems: 'center',
                color: '#1677ff',
                fontSize: 15,
                fontWeight: 800,
                letterSpacing: 1.2,
              }}
            >
              TEST
            </div>
            <div
              style={{
                color: tokens.text,
                fontSize: 20,
                fontWeight: 'bold',
                marginBottom: 2,
              }}
            >
              【{testServerLabel}】
            </div>
            <div style={{ color: dark ? '#b7d7ff' : '#0b3b91', fontSize: 13 }}>
              {lang.startsWith('zh') ? '独立测试服数据' : 'Separate test data'}
            </div>
          </Link>
        )}
        {entries.map(renderCard)}
      </div>

      <div
        style={{
          marginTop: 28,
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          fontSize: 14,
          color: tokens.muted,
        }}
      >
        <span>{ut('ui.home.experimental')}：</span>
        <Link
          to={withLangPrefix(`/${lang}/dungeon_timer/`, lang)}
          style={{
            color: tokens.accent,
            textDecoration: 'none',
            borderBottom: `1px dashed ${tokens.accent}`,
          }}
        >
          {ut('ui.home.card_labels.dungeon_timer')}
        </Link>
      </div>
    </div>
  );
}
