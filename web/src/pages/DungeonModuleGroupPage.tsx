import { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Button } from 'antd';
import { useDebug } from '../hooks/useDebug';
import { useTheme } from '../hooks/useTheme';
import { useDungeonModules } from '../hooks/useDungeonModules';
import { useSSRData } from '../context/SSRDataContext';
import { useLocale } from '../i18n/useLocale';
import { withLangPrefix } from '../i18n/LanguageContext';
import { formatGroupLabel } from '../utils/formatGroupLabel';
import { modulePlacementSuffix, useMapImageUrl } from '../utils/mapImage';
import { ssrLocalizedTitle } from '../i18n/ssrTitle';
import type { DungeonModule } from '../types/data';
import { localizedSeoDescription } from '../i18n/seo';

export default function DungeonModuleGroupPage() {
  const mapImageUrl = useMapImageUrl();
  const { group } = useParams<{ group: string }>();
  const { debug, toggle } = useDebug();
  const ssrModules = useSSRData<DungeonModule[]>(`dungeon_modules/${group}`);
  const { modules: allModules } = useDungeonModules();
  const [loading, setLoading] = useState(!ssrModules);
  const { tokens } = useTheme();
  const { t, ut, lang, dict } = useLocale();

  const modules = useMemo(() => {
    // Prefer SSR data (pre-filtered for this group)
    if (ssrModules) {
      const sorted = [...ssrModules];
      sorted.sort((a, b) => {
        const sy = (a.size_y || 1) - (b.size_y || 1);
        if (sy !== 0) return sy;
        return (a.size_x || 1) - (b.size_x || 1);
      });
      return sorted;
    }
    // Fallback: filter from full dataset
    const filtered = [...new Set(allModules.values())].filter(
      (m) => m.group === group
    );
    filtered.sort((a, b) => {
      const sy = (a.size_y || 1) - (b.size_y || 1);
      if (sy !== 0) return sy;
      return (a.size_x || 1) - (b.size_x || 1);
    });
    return filtered;
  }, [ssrModules, allModules, group]);

  useEffect(() => {
    if (ssrModules || allModules.size > 0) setLoading(false);
  }, [ssrModules, allModules]);

  const visible = debug
    ? modules
    : modules.filter((m) => m.has_img && m.has_useful_entities);
  const hiddenCount = modules.length - visible.length;

  if (loading)
    return (
      <div style={{ textAlign: 'center', color: tokens.muted, marginTop: 100 }}>
        {ut('ui.common.loading')}
      </div>
    );
  if (!modules.length)
    return (
      <div style={{ textAlign: 'center', color: '#ff6b6b', marginTop: 100 }}>
        {ut('ui.common.loading')}
      </div>
    );

  const groupLabel =
    formatGroupLabel(modules[0], t, ut) || group || ut('ui.common.ungrouped');
  const description = localizedSeoDescription(lang, dict, 'moduleGroup', {
    name: groupLabel,
    modules: modules.length || undefined,
  });

  return (
    <div style={{ maxWidth: 'var(--shell-max)' as const, margin: '0 auto' }}>
      <Helmet>
        <title>
          {ssrLocalizedTitle() ??
            `${groupLabel} | ${ut('ui.module.title')} | ${ut('ui.brand.name')}`}
        </title>
        <meta name="description" content={description} />
        <meta property="og:description" content={description} />
      </Helmet>
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <h1
          style={{
            color: tokens.accent,
            fontSize: 28,
            margin: '0 0 8px',
            display: 'inline',
          }}
        >
          【{groupLabel}】{ut('ui.module_group.title').replace('{group}', '')}
          <span style={{ color: tokens.muted, fontSize: 14, marginLeft: 12 }}>
            {ut('ui.module.count').replace('{count}', String(visible.length))}
            {hiddenCount > 0
              ? ut('ui.module_group.hidden').replace(
                  '{count}',
                  String(hiddenCount)
                )
              : ''}
          </span>
        </h1>
        <Button
          onClick={toggle}
          size="small"
          style={{ marginLeft: 12, opacity: debug ? 1 : 0.5 }}
        >
          {debug ? ut('ui.common.debug_on') : ut('ui.common.debug_off')}
        </Button>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 8,
        }}
      >
        {visible.map((mod) => {
          const sx = mod.size_x || 1;
          const sy = mod.size_y || 1;
          return (
            <Link
              key={mod.name}
              to={withLangPrefix(
                `/${lang}/dungeon_modules/${group}/${mod.name}`,
                lang
              )}
              style={{
                textDecoration: 'none',
                minWidth: 0,
                gridColumn: sx >= 2 ? `span ${sx}` : undefined,
                gridRow: sy >= 2 ? `span ${sy}` : undefined,
              }}
            >
              <div
                style={{
                  background: tokens.surface,
                  border: `1px solid ${tokens.border}`,
                  borderRadius: 5,
                  padding: 8,
                  cursor: 'pointer',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  height: '100%',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow =
                    '0 6px 16px rgba(0,0,0,0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <h3
                  style={{
                    margin: '0 0 2px 0',
                    fontSize: 20,
                    color: tokens.accent,
                    textAlign: 'center',
                    lineHeight: 1.3,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <span
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {t(mod.translation_key, mod.translation || mod.name)}
                    {modulePlacementSuffix(mod, ut)}
                  </span>
                  <span
                    style={{ fontSize: 12, color: tokens.muted, flexShrink: 0 }}
                  >
                    {sx}x{sy}
                  </span>
                </h3>
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    paddingBottom: `${(sy / sx) * 100}%`,
                    backgroundColor: tokens.bg,
                    border: `1px solid ${tokens.border}`,
                    borderRadius: 4,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      backgroundImage: `url(${mapImageUrl(mod)})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}
                  />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
