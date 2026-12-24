import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Button, Modal } from 'antd';
import { useSSRData } from '../context/SSRDataContext';
import { useDataVersion, useSeasonVersion } from '../hooks/useDataVersion';
import { useTheme } from '../hooks/useTheme';
import { useLocale } from '../i18n/useLocale';
import { withLangPrefix } from '../i18n/LanguageContext';
import { dataUrl } from '../utils/dataUrl';
import {
  isQuestSeasonCurrent,
  resetQuestProgress,
} from '../utils/questProgress';
import QuestSearchBar from '../components/QuestSearchBar';
import type { QuestSearchResult } from '../components/QuestSearchBar';
import type { NPCEntry } from '../types/quest';
import { ssrLocalizedTitle } from '../i18n/ssrTitle';
import { localizedSeoDescription } from '../i18n/seo';

function lsGet(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function lsSet(key: string, val: boolean) {
  try {
    localStorage.setItem(key, val ? '1' : '0');
  } catch {
    /* empty */
  }
}

const CATEGORY_KEYS: Record<string, string> = {
  装备NPC: 'ui.npc.equip',
  优选NPC: 'ui.npc.pref',
  可用NPC: 'ui.npc.avail',
  不推荐NPC: 'ui.npc.norec',
};

const CATEGORY_ORDER = ['装备NPC', '优选NPC', '可用NPC', '不推荐NPC'];

const checkboxStyle: React.CSSProperties = {
  accentColor: '#4CAF50',
  cursor: 'pointer',
  margin: 0,
  flexShrink: 0,
};

export default function QuestNPCPage() {
  const ssrData = useSSRData<NPCEntry[]>('quest_npc');
  const [data, setData] = useState<NPCEntry[]>(ssrData || []);
  const [, forceProgressRender] = useState(0);
  const [clearStatus, setClearStatus] = useState<null | 'done' | 'failed'>(
    null
  );
  const dataVersion = useDataVersion();
  const seasonVersion = useSeasonVersion();
  const { tokens, dark } = useTheme();
  const navigate = useNavigate();
  const { t, ut, lang, dict } = useLocale();

  const npcDisplayName = (npc: NPCEntry) =>
    t(npc.translation_key, npc.npc_name_display);

  useEffect(() => {
    if (ssrData) return;
    if (!dataVersion) return;
    fetch(dataUrl(dataVersion, '/data/json/quest_npc.json'))
      .then<NPCEntry[]>((r) => r.json())
      .then(setData)
      .catch(console.error);
  }, [ssrData, dataVersion]);

  // Only clear quest_npc_* localStorage keys when season version changes
  useEffect(() => {
    if (!seasonVersion || isQuestSeasonCurrent(seasonVersion)) return;
    try {
      resetQuestProgress(seasonVersion);
    } catch {
      return;
    }
    forceProgressRender((v) => v + 1);
  }, [seasonVersion]);

  // Keep other open quest tabs in sync after a manual or automatic reset.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith('quest_npc_'))
        forceProgressRender((v) => v + 1);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleClearProgress = () => {
    try {
      resetQuestProgress(seasonVersion);
      setClearStatus('done');
      forceProgressRender((v) => v + 1);
    } catch {
      setClearStatus('failed');
    }
    window.setTimeout(() => setClearStatus(null), 4000);
  };

  const grouped = new Map<string, NPCEntry[]>();
  for (const npc of data) {
    const cat = npc.category || '可用NPC';
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat)!.push(npc);
  }

  const sortedGroups = [...grouped.entries()]
    .sort(([a], [b]) => CATEGORY_ORDER.indexOf(a) - CATEGORY_ORDER.indexOf(b))
    .map(
      ([cat, npcs]) =>
        [
          cat,
          npcs.sort((a, b) =>
            npcDisplayName(a).localeCompare(npcDisplayName(b), lang)
          ),
        ] as const
    );

  const refresh = () => setData((prev) => [...prev]);
  const description = localizedSeoDescription(lang, dict, 'questNpcs', {
    npcs: data.length || undefined,
  });

  return (
    <div style={{ maxWidth: 'var(--shell-max)' as const, margin: '0 auto' }}>
      <Helmet>
        <title>
          {ssrLocalizedTitle() ??
            `${ut('ui.nav.quest_npc')} | ${ut('ui.brand.name')}`}
        </title>
        <meta name="description" content={description} />
        <meta name="keywords" content={ut('ui.nav.quest_npc')} />
        <meta property="og:description" content={description} />
      </Helmet>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          marginBottom: 20,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ width: '100%' }}>
          <QuestSearchBar
            allNpcs={data}
            onSelect={(r: QuestSearchResult) =>
              navigate(
                withLangPrefix(`/${lang}/quest_npc/${r.npc.npc_name}`, lang),
                {
                  state: {
                    questNumber: r.quest.quest_number,
                    searchText: r.quest.title,
                  },
                }
              )
            }
          />
        </div>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <h1
            style={{
              color: tokens.accent,
              fontSize: 36,
              margin: 0,
            }}
          >
            [{ut('ui.nav.quest_npc')}] {ut('ui.quest_detail.task_list')}
          </h1>
          <div
            style={{
              color: tokens.muted,
              fontSize: 14,
              marginTop: 4,
            }}
          >
            {ut('ui.quest_npc.active').replace('{count}', String(data.length))}
          </div>
          <div style={{ marginTop: 10 }}>
            <Button
              danger
              size="small"
              onClick={() =>
                Modal.confirm({
                  title: ut('ui.quest_npc.clear_title'),
                  content: ut('ui.quest_npc.clear_confirm'),
                  okText: ut('ui.quest_npc.clear_ok'),
                  cancelText: ut('ui.quest_npc.clear_cancel'),
                  okButtonProps: { danger: true },
                  onOk: handleClearProgress,
                })
              }
            >
              {ut('ui.quest_npc.clear')}
            </Button>
            {clearStatus && (
              <div
                role="status"
                aria-live="polite"
                style={{
                  marginTop: 6,
                  fontSize: 13,
                  color: clearStatus === 'done' ? tokens.accent : tokens.muted,
                }}
              >
                {ut(
                  clearStatus === 'done'
                    ? 'ui.quest_npc.clear_done'
                    : 'ui.quest_npc.clear_failed'
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      {sortedGroups.map(([category, npcs]) => (
        <div key={category}>
          <div
            style={{
              fontSize: 22,
              fontWeight: 'bold',
              color: dark ? '#FFC107' : '#F57F17',
              padding: '5px 0',
              borderBottom: dark ? '2px solid #FFC107' : '2px solid #F57F17',
              marginBottom: 12,
              marginTop: 24,
            }}
          >
            {ut(CATEGORY_KEYS[category] || category)} ({npcs.length})
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 12,
              marginBottom: 8,
            }}
          >
            {npcs.map((npc) => {
              const npcDone = lsGet(`quest_npc_npc_${npc.npc_name}`);
              return (
                <div
                  key={npc.npc_name}
                  style={{
                    background: tokens.card,
                    border: npcDone
                      ? '1px solid #388E3C'
                      : `1px solid ${tokens.border}`,
                    borderRadius: 8,
                    opacity: npcDone ? 0.5 : 1,
                    transition: 'opacity 0.2s',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: 20,
                      gap: 10,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={npcDone}
                      onChange={() => {
                        lsSet(`quest_npc_npc_${npc.npc_name}`, !npcDone);
                        refresh();
                      }}
                      style={{
                        ...checkboxStyle,
                        width: 22,
                        height: 22,
                        flexShrink: 0,
                      }}
                    />
                    <Link
                      to={withLangPrefix(
                        `/${lang}/quest_npc/${npc.npc_name}`,
                        lang
                      )}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        textDecoration: 'none',
                        color: tokens.text,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'baseline',
                          gap: 4,
                          fontSize: 18,
                          fontWeight: 'bold',
                          color: tokens.accent,
                          textDecoration: npcDone ? 'line-through' : 'none',
                        }}
                      >
                        {npcDisplayName(npc)}
                        <span
                          style={{
                            fontSize: 13,
                            color: tokens.muted,
                            fontWeight: 'normal',
                          }}
                        >
                          {ut('ui.quest_npc.task_count').replace(
                            '{count}',
                            String(npc.quest_count)
                          )}
                        </span>
                      </div>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
