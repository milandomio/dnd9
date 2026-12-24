import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useDataVersion } from '../hooks/useDataVersion';
import { useDebug } from '../hooks/useDebug';
import { useTheme } from '../hooks/useTheme';
import { dataUrl } from '../utils/dataUrl';
import { formatGroupLabel } from '../utils/formatGroupLabel';
import { modulePlacementSuffix, useMapImageUrl } from '../utils/mapImage';
import DebugPanel from '../components/DebugPanel';
import { useDungeonModules } from '../hooks/useDungeonModules';
import { useSSRData } from '../context/SSRDataContext';
import { useLocale } from '../i18n/useLocale';
import { ssrLocalizedTitle } from '../i18n/ssrTitle';
import type { DungeonModule, VariantNameEntry } from '../types/data';
import {
  getAdj,
  useCtrlBtn,
  useCtrlInput,
  type AdjState,
} from '../components/MapDebug';
import DebugCoordTable from '../components/DebugCoordTable';
import MapPanel from '../components/MapPanel';
import { localizedSeoDescription } from '../i18n/seo';

interface CoordEntity {
  name: string;
  translation?: string;
  translation_key?: string;
  type: string;
  color: string;
  mutually_exclusive?: boolean;
  group_size?: number;
  /** 同坐标候选池：该点只生成其中之一 */
  point_pool_size?: number;
  point_pool_entries?: VariantNameEntry[];
  point_pool_count?: number;
  coords: { x: number; y: number; z: number; version: string; label: string }[];
}

interface ModuleCoordsData {
  map_base: string;
  entities: CoordEntity[];
}

export default function DungeonModuleDetailPage() {
  const mapImageUrl = useMapImageUrl();
  const { group, name } = useParams<{ group: string; name: string }>();
  const { modules } = useDungeonModules();
  const dataKey =
    group && name ? `dungeon_modules_detail/${group}/${name}` : '';
  const ssrData = useSSRData<{
    module: DungeonModule;
    coords: ModuleCoordsData | null;
  }>(dataKey);
  const effectiveCoords = ssrData?.coords?.entities ? ssrData.coords : null;
  const effectiveModSsr = ssrData?.module?.name ? ssrData.module : null;
  const [coordsData, setCoordsData] = useState<ModuleCoordsData | null>(
    effectiveCoords
  );
  const [loading, setLoading] = useState(!effectiveCoords);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [hiddenRows, setHiddenRows] = useState<Set<string>>(new Set());
  const { debug, toggle: toggleDebug, adjOffsets, setAdjOffsets } = useDebug();
  const { tokens, dark } = useTheme();
  const ctrlBtn = useCtrlBtn();
  const ctrlInput = useCtrlInput();
  const { t, ut, lang, dict } = useLocale();

  const dataVersion = useDataVersion();

  const modFromHook = (name && modules.get(name)) || null;
  const mod = modFromHook || effectiveModSsr;

  useEffect(() => {
    if (!group || !name) return;
    if (effectiveCoords) {
      setCoordsData(effectiveCoords);
      setHidden(new Set(effectiveCoords.entities.map((e) => e.name)));
      setLoading(false);
      return;
    }
    setCoordsData(null);
    setLoading(true);
    if (!dataVersion) return;
    let cancelled = false;
    const coordsUrl = dataUrl(
      dataVersion,
      `/data/json/dungeon_modules_coords/${encodeURIComponent(name)}.json`
    );
    fetch(coordsUrl)
      .then((r) => {
        if (!r.ok) throw new Error(`module coords HTTP ${r.status}`);
        return r.json() as Promise<ModuleCoordsData>;
      })
      .then((coords) => {
        if (cancelled) return;
        setCoordsData(coords);
        if (coords) {
          setHidden(new Set(coords.entities.map((e) => e.name)));
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) console.error(error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [group, name, dataVersion, effectiveCoords]);

  if (loading)
    return (
      <div
        aria-busy="true"
        style={{
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          color: tokens.muted,
        }}
      >
        <div style={{ height: 38, width: 'min(520px, 85%)' }} />
        <div
          style={{
            minHeight: 360,
            aspectRatio: '16 / 9',
            maxWidth: '100%',
            background: tokens.surface,
            borderRadius: 6,
          }}
        />
        <span>{ut('ui.common.loading')}</span>
      </div>
    );
  if (!mod)
    return (
      <div
        aria-busy="true"
        style={{
          minHeight: '60vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: tokens.muted,
        }}
      >
        {ut('ui.common.loading')}
      </div>
    );

  const m = mod;
  const moduleDisplayName = `${t(m.translation_key, m.translation || m.name)}${modulePlacementSuffix(m, ut)}`;
  const groupLabel = formatGroupLabel(m, t, ut);
  const sx = m.size_x || 1;
  const sy = m.size_y || 1;
  const baseRange = m.range || Math.max(sx, sy) * 1600 || 1600;
  const adj = getAdj(m.name, m.rotate, adjOffsets);
  const range = baseRange + adj.range || 1600;
  const offX = (m.offset_x || 0) + adj.x;
  const offY = (m.offset_y || 0) + adj.y;

  function setAdjField(field: string, value: number | boolean) {
    setAdjOffsets((prev: AdjState) => {
      const cur = prev[m.name] || {
        x: 0,
        y: 0,
        range: 0,
        rotate: 0,
        mirrorX: false,
        mirrorY: false,
      };
      return { ...prev, [m.name]: { ...cur, [field]: value } };
    });
  }

  const entities = coordsData?.entities ?? [];

  const toggle = (entityName: string) => {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(entityName)) next.delete(entityName);
      else next.add(entityName);
      return next;
    });
  };

  const toggleRow = (key: string, forceShow?: boolean) => {
    setHiddenRows((prev) => {
      const next = new Set(prev);
      const currentlyHidden = next.has(key);
      if (forceShow === true || (forceShow === undefined && currentlyHidden)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const dots: {
    entity: CoordEntity;
    x: number;
    y: number;
    z: number;
    idx: number;
  }[] = [];
  for (const e of entities) {
    e.coords.forEach((c, j) => {
      if (hidden.has(e.name) || hiddenRows.has(`${e.name}-${j}`)) return;
      dots.push({ entity: e, x: c.x, y: c.y, z: c.z, idx: j });
    });
  }
  const totalCoords = dots.length;
  const description = localizedSeoDescription(lang, dict, 'module', {
    name: moduleDisplayName,
    group: groupLabel,
    width: sx,
    height: sy,
    entities: entities.length || undefined,
    locations:
      entities.reduce((count, entity) => count + entity.coords.length, 0) ||
      undefined,
  });

  return (
    <div style={{ maxWidth: 'var(--shell-max)' as const, margin: '0 auto' }}>
      <DebugPanel
        buttons={[
          {
            label: ut('ui.common.debug_on'),
            activeLabel: ut('ui.common.debug_off'),
            active: debug,
            onClick: toggleDebug,
          },
        ]}
      />

      <Helmet>
        <title>
          {ssrLocalizedTitle() ??
            `${moduleDisplayName} | ${ut('ui.module.title')} | ${ut('ui.brand.name')}`}
        </title>
        <meta name="description" content={description} />
        <meta property="og:description" content={description} />
      </Helmet>
      <h1
        style={{
          textAlign: 'center',
          color: tokens.accent,
          fontSize: 28,
          margin: '0 0 8px',
        }}
      >
        【{moduleDisplayName}】
        {ut('ui.module_detail.title').replace('{name}', '')}
        <span style={{ color: tokens.muted, fontSize: 14, marginLeft: 12 }}>
          {groupLabel} | {sx}x{sy}
        </span>
      </h1>

      <div
        style={{
          display: 'grid',
          gap: 6,
          gridTemplateColumns: 'repeat(8, 1fr)',
        }}
      >
        <div
          key={m.name}
          style={{
            gridColumn: entities.length > 0 ? 'span 5' : 'span 8',
            background: tokens.surface,
            border: `1px solid ${tokens.border}`,
            borderRadius: 5,
            padding: 8,
          }}
        >
          <MapPanel
            imageSrc={mapImageUrl(m)}
            sx={sx}
            sy={sy}
            dots={dots.map((d) => ({
              x: d.x,
              y: d.y,
              z: d.z,
              color: d.entity.color,
              title: t(
                d.entity.translation_key,
                d.entity.translation || d.entity.name
              ),
            }))}
            offX={offX}
            offY={offY}
            adj={adj}
            range={range}
          />
        </div>

        {entities.length > 0 && (
          <div
            style={{
              gridColumn: 'span 3',
              background: tokens.surface,
              border: `1px solid ${tokens.border}`,
              borderRadius: 5,
              padding: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <button
              onClick={() => {
                if (hidden.size === 0) {
                  setHidden(new Set(entities.map((e) => e.name)));
                } else {
                  setHidden(new Set());
                }
              }}
              style={{
                padding: '8px 0',
                border: `2px solid ${tokens.border}`,
                borderRadius: 5,
                cursor: 'pointer',
                fontSize: 22,
                fontWeight: 'bold',
                color: tokens.text,
                background: 'transparent',
                transition: 'all 0.2s',
                width: '100%',
              }}
            >
              {hidden.size === 0
                ? ut('ui.common.hide_all')
                : ut('ui.common.show_all')}
            </button>
            {(['monster', 'item', 'props', 'decoration'] as const).map(
              (type) => {
                const group = entities.filter((e) => e.type === type);
                if (!group.length) return null;
                const labels: Record<
                  string,
                  { icon: string; labelKey: string }
                > = {
                  monster: { icon: '👹', labelKey: 'ui.module_detail.monster' },
                  item: { icon: '📦', labelKey: 'ui.module_detail.item' },
                  decoration: {
                    icon: '🔥',
                    labelKey: 'ui.module_detail.decoration',
                  },
                  props: { icon: '🏛️', labelKey: 'ui.module_detail.prop' },
                };
                const { icon, labelKey } = labels[type];
                return (
                  <div key={type}>
                    <div
                      style={{
                        fontSize: 20,
                        fontWeight: 'bold',
                        color: dark ? '#FFC107' : '#F57F17',
                        marginBottom: 4,
                        paddingLeft: 2,
                      }}
                    >
                      {icon} {ut(labelKey)}
                    </div>
                    <div>
                      {group.map((e) => (
                        <button
                          key={e.name}
                          onClick={() => toggle(e.name)}
                          style={{
                            padding: '4px 8px',
                            border: `2px solid ${e.color}`,
                            borderRadius: 5,
                            cursor: 'pointer',
                            fontSize: 19,
                            fontWeight: 'bold',
                            color: tokens.text,
                            background: hidden.has(e.name)
                              ? 'transparent'
                              : e.color,
                            opacity: hidden.has(e.name) ? 0.3 : 1,
                            transition: 'all 0.2s',
                            margin: 2,
                            display: 'inline-flex',
                            alignItems: 'center',
                          }}
                        >
                          {t(e.translation_key, e.translation || e.name)}
                          <span style={{ fontSize: 14, marginLeft: 4 }}>
                            ({e.coords.length}
                            {e.mutually_exclusive
                              ? ut('ui.module_detail.select_one')
                              : ut('ui.module_detail.points')}
                            )
                          </span>
                          {(e.point_pool_entries?.length ?? 0) > 0 && (
                            <span
                              style={{
                                fontSize: 13,
                                fontWeight: 'normal',
                                marginLeft: 6,
                                opacity: 0.85,
                              }}
                            >
                              {ut('ui.pool.point_pool')
                                .replace(
                                  '{count}',
                                  String(
                                    e.point_pool_size ??
                                      e.point_pool_entries?.length ??
                                      0
                                  )
                                )
                                .replace(
                                  '{members}',
                                  (e.point_pool_entries ?? [])
                                    .map((entry) =>
                                      t(entry.translation_key, entry.name)
                                    )
                                    .join(ut('ui.location.map_sep'))
                                )}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }
            )}
          </div>
        )}

        {debug && (
          <div
            style={{
              gridColumn: '1 / -1',
              fontSize: 11,
              color: tokens.muted,
              marginBottom: 4,
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
              background: tokens.surface,
              borderRadius: 5,
              padding: 8,
            }}
          >
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <span style={{ color: tokens.muted }}>
                {ut('ui.debug.range')}
              </span>
              <button
                onClick={() =>
                  setAdjField('range', Math.round(range / 2) - baseRange)
                }
                style={ctrlBtn}
              >
                ÷2
              </button>
              <input
                type="number"
                value={range}
                onChange={(e) =>
                  setAdjField('range', Number(e.target.value) - baseRange)
                }
                style={ctrlInput}
                step={100}
              />
              <button
                onClick={() => setAdjField('range', range * 2 - baseRange)}
                style={ctrlBtn}
              >
                x2
              </button>
              <span
                style={{ color: tokens.muted, fontSize: 12, marginLeft: 4 }}
              >
                ↻{adj.rotate}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <span style={{ color: tokens.muted }}>
                {ut('ui.debug.offset')}
              </span>
              <button
                onClick={() => setAdjField('y', adj.y - 50)}
                style={ctrlBtn}
              >
                ↑
              </button>
              <button
                onClick={() => setAdjField('y', adj.y + 50)}
                style={ctrlBtn}
              >
                ↓
              </button>
              <button
                onClick={() => setAdjField('x', adj.x - 50)}
                style={ctrlBtn}
              >
                ←
              </button>
              <button
                onClick={() => setAdjField('x', adj.x + 50)}
                style={ctrlBtn}
              >
                →
              </button>
              <span style={{ color: tokens.muted, marginLeft: 8 }}>X:</span>
              <input
                type="number"
                value={offX}
                onChange={(e) =>
                  setAdjField('x', Number(e.target.value) - (m.offset_x || 0))
                }
                style={ctrlInput}
                step={10}
              />
              <span style={{ color: tokens.muted }}>Y:</span>
              <input
                type="number"
                value={offY}
                onChange={(e) =>
                  setAdjField('y', Number(e.target.value) - (m.offset_y || 0))
                }
                style={ctrlInput}
                step={10}
              />
            </div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <button
                onClick={() =>
                  setAdjField('rotate', ((adj.rotate ?? 0) + 90) % 360)
                }
                style={ctrlBtn}
              >
                ↻ {ut('ui.debug.rotate')}
              </button>
              <button
                onClick={() => setAdjField('mirrorX', !adj.mirrorX)}
                style={{
                  ...ctrlBtn,
                  background: adj.mirrorX ? '#4CAF50' : '#555',
                }}
              >
                ⇄ {ut('ui.debug.mirror_horizontal')}
              </button>
              <button
                onClick={() => setAdjField('mirrorY', !adj.mirrorY)}
                style={{
                  ...ctrlBtn,
                  background: adj.mirrorY ? '#4CAF50' : '#555',
                }}
              >
                ⇅ {ut('ui.debug.mirror_vertical')}
              </button>
              <button
                onClick={() =>
                  setAdjOffsets((prev) => {
                    const n = { ...prev };
                    delete n[m.name];
                    return n;
                  })
                }
                style={ctrlBtn}
              >
                ↺ {ut('ui.debug.reset')}
              </button>
            </div>
          </div>
        )}
      </div>

      {debug &&
        (() => {
          const rows = entities.flatMap((e) =>
            e.coords.map((c, j) => {
              const rowKey = `${e.name}-${j}`;
              return {
                key: rowKey,
                group: groupLabel,
                monster: {
                  name: e.name,
                  translation: t(e.translation_key, e.translation || e.name),
                  color: e.color,
                  onToggle: () => toggle(e.name),
                },
                file: '',
                mapName: m.name,
                mapLabel: moduleDisplayName,
                label: c.label || '',
                x: c.x,
                y: c.y,
                z: c.z,
                hidden: hidden.has(e.name) || hiddenRows.has(rowKey),
              };
            })
          );
          function batchToggle(pred: (r: (typeof rows)[number]) => boolean) {
            const matched = rows.filter(pred);
            if (matched.length === 0) return;
            const allHidden = matched.every((r) => r.hidden);
            for (const r of matched) {
              const eName = r.monster?.name;
              if (allHidden) {
                if (eName && hidden.has(eName)) {
                  toggle(eName);
                }
                toggleRow(r.key, true);
              } else {
                toggleRow(r.key, false);
              }
            }
          }
          return (
            <DebugCoordTable
              rows={rows}
              onToggleRow={toggleRow}
              onToggleGroup={(gk) => batchToggle((r) => r.group === gk)}
              onToggleMarkName={(name) =>
                batchToggle((r) => r.monster?.name === name)
              }
              onToggleFile={(f) => batchToggle((r) => r.file === f)}
              onToggleMap={(mn) => batchToggle((r) => r.mapName === mn)}
              onToggleLabel={(l) => batchToggle((r) => r.label === l)}
              showMonster
            />
          );
        })()}

      <div
        style={{
          marginTop: 10,
          padding: 10,
          background: tokens.surface,
          borderRadius: 5,
          fontSize: 15,
          textAlign: 'center',
          color: tokens.muted,
        }}
      >
        <strong>
          {ut('ui.module_detail.pos_stat').replace(
            '{count}',
            String(totalCoords)
          )}
        </strong>
        {entities.length > 0 && (
          <>
            <br />
            <strong>{ut('ui.module_detail.entities')}</strong>{' '}
            {entities
              .map(
                (e) =>
                  `${t(e.translation_key, e.translation || e.name)}(${e.coords.length})`
              )
              .join('、')}
          </>
        )}
      </div>
    </div>
  );
}
