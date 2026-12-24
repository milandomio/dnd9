import { useCallback, useEffect, useRef, useMemo, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import type {
  ItemEntity,
  MonsterEntity,
  PropsEntity,
  Coord,
  DungeonModule,
  GroupDropInfo,
  LootdropItem,
  VariantNameEntry,
} from '../types/data';
import { useSSRData } from '../context/SSRDataContext';
import { useDataVersion } from '../hooks/useDataVersion';
import { useDungeonModules } from '../hooks/useDungeonModules';
import { useDebug } from '../hooks/useDebug';
import { useTheme } from '../hooks/useTheme';
import DebugPanel from '../components/DebugPanel';
import SectionHeader from '../components/SectionHeader';
import GroupFilter from '../components/GroupFilter';
import {
  getAdj,
  useCtrlBtn,
  useCtrlInput,
  type AdjState,
} from '../components/MapDebug';
import MonsterDropSwitch from '../components/MonsterDropSwitch';
import VariantSwitch from '../components/VariantSwitch';
import DebugCoordTable from '../components/DebugCoordTable';
import LocationStats from '../components/LocationStats';
import ReferenceDropRates from '../components/ReferenceDropRates';
import CompositeRate from '../components/CompositeRate';
import MapPanel from '../components/MapPanel';
import MapImageRecognition from '../components/MapImageRecognition';
import { dataUrl, getSiteProfile } from '../utils/dataUrl';
import { formatGroupLabel } from '../utils/formatGroupLabel';
import { HIDDEN_DROP_RATE_MODES, hasVisibleDropRate } from '../utils/dropRate';
import { useLocale } from '../i18n/useLocale';
import { ssrLocalizedTitle } from '../i18n/ssrTitle';
import {
  applyModuleSpawnRate,
  getRareModuleSpawnRate,
} from '../utils/moduleSpawnRate';
import { localizedSeoDescription } from '../i18n/seo';
import { isRecognizableMapImage, useMapImageUrl } from '../utils/mapImage';
import type { MapImageTemplate } from '../utils/mapImageRecognition';

const GROUP_ORDER = [
  'GoblinCave',
  'FireDeep',
  'IceCavern',
  'IceAbyss',
  'Ruins',
  'Crypt',
  'Inferno',
  'ShipGraveyard',
];

type Entity = ItemEntity | MonsterEntity | PropsEntity;

function subPoolGenerationRate(coords: Coord[]): number {
  const parentPools = new Map<
    string,
    { size: number; subGroups: Set<string> }
  >();
  for (const coord of coords) {
    if (
      !coord.group_parent ||
      !coord.sub_group_parent ||
      !coord.parent_pool_size ||
      coord.parent_pool_size <= 0
    ) {
      continue;
    }
    const parentPool = parentPools.get(coord.group_parent) ?? {
      size: coord.parent_pool_size,
      subGroups: new Set<string>(),
    };
    parentPool.subGroups.add(coord.sub_group_parent);
    parentPools.set(coord.group_parent, parentPool);
  }
  if (parentPools.size === 0) return 0;

  const missAll = [...parentPools.values()].reduce(
    (probability, parentPool) =>
      probability *
      (1 - Math.min(1, parentPool.subGroups.size / parentPool.size)),
    1
  );
  return Math.round((1 - missAll) * 10000) / 100;
}

export default function DetailPage() {
  const mapImageUrl = useMapImageUrl();
  const spawnOnly = getSiteProfile(useLocation().pathname) === 'test';
  const { page, name } = useParams<{ page: string; name: string }>();
  const dataKey = `${page}/${name ? decodeURIComponent(name) : ''}`;
  const ssrData = useSSRData<{
    entity: Entity;
    modules: DungeonModule[];
    isDetailTemplate?: boolean;
  }>(dataKey);
  const [entity, setEntity] = useState<Entity | null>(
    ssrData?.entity?.coords ? ssrData.entity : null
  );
  const [itemVariantData, setItemVariantData] = useState<{
    itemName: string;
    variantRarity: NonNullable<LootdropItem['variant_rarity']>;
  } | null>(null);
  const itemVariantEntity =
    page === 'items' ? (entity as ItemEntity | null) : null;
  const itemVariantRarity =
    itemVariantData && itemVariantData.itemName === entity?.name
      ? itemVariantData.variantRarity
      : null;
  const isDetailTemplate =
    ssrData?.isDetailTemplate && entity?.isDetailTemplate;
  const { modules: globalModules } = useDungeonModules();
  // Resolve module by coord's map field (now resolved module name)
  const modules = useMemo(() => {
    const mm = new Map<string, DungeonModule>();
    if (!entity?.coords) return mm;
    const sourceModules =
      globalModules.size > 0 ? globalModules : ssrData?.modules;
    for (const c of entity.coords) {
      if (mm.has(c.map)) continue;
      const mod =
        sourceModules instanceof Map
          ? sourceModules.get(c.map)
          : sourceModules?.find((m) =>
              [
                m.name,
                ...(m.names ?? []),
                m.sl_base_name,
                ...(m.all_sl_base_names ?? []),
              ].includes(c.map)
            );
      if (mod) mm.set(c.map, mod);
    }
    return mm;
  }, [entity?.coords, globalModules, ssrData?.modules]);
  const [hiddenRows, setHiddenRows] = useState<Set<string>>(new Set());
  const [modeFilter, setModeFilter] = useState('');
  const [hideZeroRate, setHideZeroRate] = useState(true);
  const [mapRecognitionEnabled, setMapRecognitionEnabled] = useState(false);
  // '' shows every dungeon group; any other value narrows the page to one.
  const [groupFilter, setGroupFilter] = useState('');
  const [visibleMaps, setVisibleMaps] = useState<Set<string>>(new Set());

  const dataVersion = useDataVersion();
  const observerRef = useRef<IntersectionObserver | null>(null);

  const { debug, toggle, adjOffsets, setAdjOffsets } = useDebug();
  const { tokens, dark } = useTheme();
  const { t, ut, lang, dict } = useLocale();
  const ctrlBtn = useCtrlBtn();
  const ctrlInput = useCtrlInput();

  const mapRef = useCallback(
    (mapName: string, element: HTMLDivElement | null) => {
      if (!element) return;
      if (typeof IntersectionObserver === 'undefined') {
        setVisibleMaps((prev) => {
          if (prev.has(mapName)) return prev;
          const next = new Set(prev);
          next.add(mapName);
          return next;
        });
        return;
      }
      if (!observerRef.current) {
        observerRef.current = new IntersectionObserver(
          (entries) => {
            setVisibleMaps((prev) => {
              const next = new Set(prev);
              for (const entry of entries) {
                const mapName = (entry.target as HTMLElement).dataset.mapName;
                if (!mapName) continue;
                if (entry.isIntersecting) next.add(mapName);
                else next.delete(mapName);
              }
              return next;
            });
          },
          { rootMargin: '600px' }
        );
      }
      element.dataset.mapName = mapName;
      observerRef.current.observe(element);
    },
    []
  );

  useEffect(() => {
    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
  }, []);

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

  function myGetAdj(mapName: string, mod: DungeonModule | undefined) {
    return getAdj(mapName, mod?.rotate, adjOffsets);
  }

  function setAdj(mapName: string, field: string, value: number | boolean) {
    setAdjOffsets((prev: AdjState) => {
      const cur = prev[mapName] || {
        x: 0,
        y: 0,
        range: 0,
        rotate: 0,
        mirrorX: false,
        mirrorY: false,
      };
      return { ...prev, [mapName]: { ...cur, [field]: value } };
    });
  }

  useEffect(() => {
    if (!page || !name) return;
    if (ssrData?.entity?.coords && !ssrData.isDetailTemplate) {
      setEntity(ssrData.entity);
      return;
    }
    setEntity(null);
    if (!dataVersion) return;
    const decoded = decodeURIComponent(name!);
    const url = dataUrl(dataVersion, `/data/json/${page}/${decoded}.json`);
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then((r) => {
        if (!r.ok)
          throw new Error(`entity HTTP ${r.status}: ${page}/${decoded}`);
        return r.json() as Promise<Entity>;
      })
      .then((entityData) => {
        if (!controller.signal.aborted) setEntity(entityData);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.error(error);
      });
    return () => controller.abort();
  }, [page, name, ssrData, dataVersion]);

  useEffect(() => {
    if (
      !itemVariantEntity ||
      (itemVariantEntity.variant_count ?? 0) <= 1 ||
      !dataVersion
    ) {
      setItemVariantData(null);
      return;
    }

    const itemName = itemVariantEntity.name;
    const controller = new AbortController();
    setItemVariantData(null);
    fetch(
      dataUrl(
        dataVersion,
        '/data/json/lootdrops/' + encodeURIComponent(itemName) + '.json'
      ),
      { signal: controller.signal }
    )
      .then((response) => {
        if (response.status === 404) return null;
        if (!response.ok) {
          throw new Error('lootdrop HTTP ' + response.status + ': ' + itemName);
        }
        return response.json() as Promise<LootdropItem>;
      })
      .then((lootdropData) => {
        if (controller.signal.aborted) return;
        const variantRarity = lootdropData?.variant_rarity;
        setItemVariantData(
          variantRarity && Object.keys(variantRarity).length > 1
            ? { itemName, variantRarity }
            : null
        );
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.error(error);
      });

    return () => controller.abort();
  }, [itemVariantEntity, dataVersion]);

  const routeName = name ? decodeURIComponent(name) : '';
  if (!entity || entity.name !== routeName)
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
        <div style={{ height: 38, width: 'min(420px, 80%)' }} />
        <div style={{ height: 32, width: 'min(760px, 100%)' }} />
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

  const entityLabel = t(
    entity.translation_key,
    entity.translation || entity.name
  );
  const pageLabel = ut(`ui.nav.${page}`);

  const coords = entity.coords ?? [];
  const description = localizedSeoDescription(lang, dict, 'entity', {
    name: entityLabel,
    locations: coords.length || undefined,
  });
  const visibleCoords = coords.filter(
    (c, i) => !hiddenRows.has(`${c.file}-${i}`)
  );
  const grouped = new Map<string, Coord[]>();
  for (const c of visibleCoords) {
    if (!grouped.has(c.map)) grouped.set(c.map, []);
    grouped.get(c.map)!.push(c);
  }

  const groupedByType = new Map<
    string,
    Array<{ mapName: string; mod: DungeonModule | undefined; coords: Coord[] }>
  >();
  for (const [mapName, mapCoords] of grouped) {
    const mod = modules.get(mapName);
    const g = mod?.group || '';
    if (!groupedByType.has(g)) groupedByType.set(g, []);
    groupedByType.get(g)!.push({ mapName, mod, coords: mapCoords });
  }

  // Sort items within each group: size first, then coord count
  for (const [, items] of groupedByType) {
    items.sort((a, b) => {
      const sy_a = a.mod?.size_y ?? 1;
      const sy_b = b.mod?.size_y ?? 1;
      const sx_a = a.mod?.size_x ?? 1;
      const sx_b = b.mod?.size_x ?? 1;
      if (sy_a !== sy_b) return sy_a - sy_b;
      if (sx_a !== sx_b) return sx_a - sx_b;
      return b.coords.length - a.coords.length;
    });
  }

  const groupOrder = GROUP_ORDER;
  const sortedGroups = [...groupedByType.entries()].sort(
    ([a, aItems], [b, bItems]) => {
      const totalA = aItems.reduce((s, item) => s + item.coords.length, 0);
      const totalB = bItems.reduce((s, item) => s + item.coords.length, 0);
      if (totalA !== totalB) return totalB - totalA;
      if (!a && !b) return 0;
      if (!a) return 1;
      if (!b) return -1;
      return groupOrder.indexOf(a) - groupOrder.indexOf(b);
    }
  );

  // Build flat sections list, splitting groups by spawn type
  interface DetailSection {
    sectionKey: string;
    groupName: string;
    subLabel: string;
    items: Array<{
      mapName: string;
      mod: DungeonModule | undefined;
      coords: Coord[];
    }>;
    gdi: GroupDropInfo[];
  }
  function labelMatch(label: string, t: string): boolean {
    const lUndersea = label.includes('UnderSea') || label.includes('海底');
    const lSpecial = label.includes('Special') || label.includes('特殊');
    const lRandom = label.includes('Random') || label.includes('随机');
    const eUndersea = t.includes('海底');
    const eSpecial = t.includes('特殊');
    const eRandom = t.includes('随机');
    if (eUndersea && !lUndersea) return false;
    if (eSpecial && !lSpecial) return false;
    if (eRandom && !lRandom) return false;
    return true;
  }
  const sections: DetailSection[] = [];
  for (const [groupName, items] of sortedGroups) {
    const gdi = (entity.group_drop_info?.[groupName] ?? []) as GroupDropInfo[];
    const specialEntries = gdi.filter((e) => e.translation.includes('特殊'));
    const randomEntries = gdi.filter(
      (e) => e.translation.includes('随机') && !e.translation.includes('特殊')
    );
    const regularEntries = gdi.filter(
      (e) =>
        !e.translation.includes('特殊') &&
        !e.translation.includes('随机') &&
        !e.translation.includes('海底')
    );
    if (specialEntries.length === 0 && randomEntries.length === 0) {
      sections.push({
        sectionKey: groupName,
        groupName,
        subLabel: '',
        items,
        gdi: regularEntries,
      });
      continue;
    }
    const regularItems: typeof items = [];
    const specialItemBuckets = new Map<
      string,
      { items: typeof items; entry: GroupDropInfo }
    >();
    const randomItemBuckets = new Map<
      string,
      { items: typeof items; entry: GroupDropInfo }
    >();
    for (const se of specialEntries) {
      specialItemBuckets.set(se.translation, { items: [], entry: se });
    }
    for (const re of randomEntries) {
      randomItemBuckets.set(re.translation, { items: [], entry: re });
    }
    for (const item of items) {
      const regCoords = item.coords.filter(
        (c) =>
          !(c.label || '').includes('Special') &&
          !(c.label || '').includes('特殊') &&
          !(c.label || '').includes('Random') &&
          !(c.label || '').includes('随机')
      );
      if (regCoords.length > 0) {
        regularItems.push({ ...item, coords: regCoords });
      }
      for (const se of specialEntries) {
        const specCoords = item.coords.filter((c) =>
          labelMatch(c.label || '', se.translation)
        );
        if (specCoords.length > 0) {
          specialItemBuckets.get(se.translation)!.items.push({
            ...item,
            coords: specCoords,
          });
        }
      }
      for (const re of randomEntries) {
        const randCoords = item.coords.filter((c) =>
          labelMatch(c.label || '', re.translation)
        );
        if (randCoords.length > 0) {
          randomItemBuckets.get(re.translation)!.items.push({
            ...item,
            coords: randCoords,
          });
        }
      }
    }
    if (regularItems.length > 0) {
      sections.push({
        sectionKey: groupName,
        groupName,
        subLabel: '',
        items: regularItems,
        gdi: regularEntries,
      });
    }
    function pushVariantSections(
      buckets: Map<string, { items: typeof items; entry: GroupDropInfo }>
    ) {
      const sorted = [...buckets.entries()]
        .filter(([, b]) => b.items.length > 0)
        .sort(([, a], [, b]) => a.entry.spawn_rate - b.entry.spawn_rate);
      for (const [, { items, entry }] of sorted) {
        const rateStr = `${entry.spawn_rate}%`;
        const dropStr = spawnOnly
          ? ''
          : Object.entries(entry.drop_rates)
              .filter(([m]) => !HIDDEN_DROP_RATE_MODES.has(m))
              .map(([m, r]) => `[${m}:${r}%]`)
              .join('');
        sections.push({
          sectionKey: `${groupName}__${entry.translation}`,
          groupName,
          subLabel: ` ${entry.translation}${rateStr}${dropStr}`,
          items,
          gdi: [entry],
        });
      }
    }
    pushVariantSections(specialItemBuckets);
    pushVariantSections(randomItemBuckets);
  }

  // Score each item by spawn_rate × 豪客赛 drop_rate, same as lootdrop pages
  function itemScore(item: { coords: Coord[] }, gdi: GroupDropInfo[]): number {
    let total = 0;
    const varGroups = new Map<
      string,
      { score: number; positions: Set<string>; variantCount: number }
    >();
    for (const c of item.coords) {
      const label = c.label || '';
      const vc = c.variant_count ?? 1;
      const match = gdi.find((e) => labelMatch(label, e.translation));
      if (!match) continue;
      const sr = match.spawn_rate;
      const dr = match.drop_rates['豪客赛'] ?? 0;
      const s = spawnOnly ? (c.spawn_rate ?? sr) : (sr * dr) / 100;
      if (vc > 1) {
        const key = c.group_parent || `${c.file}::${vc}`;
        const group = varGroups.get(key);
        if (group) {
          group.positions.add(`${c.x},${c.y},${c.z}`);
        } else {
          varGroups.set(key, {
            score: s,
            positions: new Set([`${c.x},${c.y},${c.z}`]),
            variantCount: vc,
          });
        }
      } else {
        total += s;
      }
    }
    for (const group of varGroups.values()) {
      total += (group.score * group.positions.size) / group.variantCount;
    }
    return Math.round(total * 10000) / 10000;
  }
  // Sort items within each section by score desc, then non-variant first, then coord count desc
  for (const sec of sections) {
    sec.items.sort((a, b) => {
      const sa = itemScore(a, sec.gdi);
      const sb = itemScore(b, sec.gdi);
      if (sa !== sb) return sb - sa;
      const vA = a.coords.some((c) => (c.variant_count ?? 1) > 1);
      const vB = b.coords.some((c) => (c.variant_count ?? 1) > 1);
      if (vA !== vB) return vA ? 1 : -1;
      if (a.coords.length !== b.coords.length)
        return b.coords.length - a.coords.length;
      const syA = a.mod?.size_y ?? 1;
      const syB = b.mod?.size_y ?? 1;
      if (syA !== syB) return syA - syB;
      const sxA = a.mod?.size_x ?? 1;
      const sxB = b.mod?.size_x ?? 1;
      return sxA - sxB;
    });
  }
  // Sort sections by group total comprehensive score (matching lootdrop page behavior)
  const groupTotalScore = new Map<string, number>();
  for (const sec of sections) {
    const total = sec.items.reduce(
      (s, item) => s + itemScore(item, sec.gdi),
      0
    );
    groupTotalScore.set(
      sec.groupName,
      (groupTotalScore.get(sec.groupName) ?? 0) + total
    );
  }
  sections.sort((a, b) => {
    if (a.groupName === b.groupName) {
      const aIsSpecial = !!a.subLabel;
      const bIsSpecial = !!b.subLabel;
      if (aIsSpecial !== bIsSpecial) return aIsSpecial ? 1 : -1;
      if (aIsSpecial && bIsSpecial) {
        const sa = a.items.reduce((s, item) => s + itemScore(item, a.gdi), 0);
        const sb = b.items.reduce((s, item) => s + itemScore(item, b.gdi), 0);
        return sb - sa;
      }
      return 0;
    }
    const ga = groupTotalScore.get(a.groupName) ?? 0;
    const gb = groupTotalScore.get(b.groupName) ?? 0;
    if (ga !== gb) return gb - ga;
    const ca = a.items.reduce((s, item) => s + item.coords.length, 0);
    const cb = b.items.reduce((s, item) => s + item.coords.length, 0);
    if (ca !== cb) return cb - ca;
    return groupOrder.indexOf(a.groupName) - groupOrder.indexOf(b.groupName);
  });

  const groupOptions = sortedGroups.map(([name, groupItems]) => ({
    name,
    label: formatGroupLabel(groupItems[0]?.mod, t, ut) || name,
  }));

  // Ignore a stale selection (e.g. after switching entity) without an effect:
  // this sits below an early return, so a hook is not allowed here.
  const activeGroupFilter = groupOptions.some(
    (group) => group.name === groupFilter
  )
    ? groupFilter
    : '';

  const visibleSections = activeGroupFilter
    ? sections.filter((sec) => sec.groupName === activeGroupFilter)
    : sections;

  const recognitionTemplates: MapImageTemplate[] = [];
  if (mapRecognitionEnabled) {
    const recognitionImageUrls = new Set<string>();
    for (const sec of visibleSections) {
      for (const item of sec.items) {
        const visibleCoords = hideZeroRate
          ? item.coords.filter((coord) => {
              const match = sec.gdi.find((entry) =>
                labelMatch(coord.label || '', entry.translation)
              );
              if (!match) return true;
              return spawnOnly
                ? match.spawn_rate > 0
                : hasVisibleDropRate(match.drop_rates, modeFilter);
            })
          : item.coords;
        const module = item.mod;
        if (!visibleCoords.length || !module?.has_img) continue;
        const imageUrl = mapImageUrl(module, Boolean(isDetailTemplate));
        if (
          !isRecognizableMapImage(imageUrl) ||
          recognitionImageUrls.has(imageUrl)
        )
          continue;
        recognitionImageUrls.add(imageUrl);
        recognitionTemplates.push({
          id: item.mapName,
          url: imageUrl,
          label: t(module.translation_key, module.translation || item.mapName),
          group: module.group,
          groupLabel: formatGroupLabel(module, t, ut) || module.group,
        });
      }
    }
  }

  let bottomCount = 0;
  const bottomMapsSet = new Set<string>();
  if (!hideZeroRate) {
    for (const sec of visibleSections) {
      for (const item of sec.items) {
        bottomCount += item.coords.length;
        bottomMapsSet.add(item.mapName);
      }
    }
  } else {
    for (const sec of visibleSections) {
      for (const item of sec.items) {
        for (const c of item.coords) {
          const match = sec.gdi.find((e) =>
            labelMatch(c.label || '', e.translation)
          );
          if (match) {
            if (
              !(spawnOnly
                ? match.spawn_rate > 0
                : hasVisibleDropRate(match.drop_rates, modeFilter))
            )
              continue;
          }
          bottomCount++;
          bottomMapsSet.add(item.mapName);
        }
      }
    }
  }

  return (
    <div style={{ maxWidth: 'var(--shell-max)' as const, margin: '0 auto' }}>
      <Helmet>
        <title>
          {ssrLocalizedTitle() ??
            `${entityLabel} -${pageLabel} | ${ut('ui.brand.name')}`}
        </title>
        <meta name="description" content={description} />
        <meta name="keywords" content={ut('ui.seo.keywords')} />
        <meta
          property="og:title"
          content={
            ssrLocalizedTitle() ??
            `${entityLabel} -${pageLabel} | ${ut('ui.brand.name')}`
          }
        />
        <meta property="og:description" content={description} />
      </Helmet>
      <h1
        style={{
          textAlign: 'center',
          color: tokens.accent,
          fontSize: 36,
          margin: '0 0 12px',
        }}
      >
        {entityLabel} {ut('ui.list.locations')}
      </h1>

      {page === 'items' && itemVariantRarity && (
        <div
          role="group"
          aria-labelledby="item-rarity-label"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            marginBottom: 10,
          }}
        >
          <span
            id="item-rarity-label"
            style={{
              color: tokens.muted,
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {ut('ui.detail.rarity')}
          </span>
          <VariantSwitch
            variantRarity={itemVariantRarity}
            itemName={entity.name}
            currentSuffix={null}
            highlightDefault={false}
          />
        </div>
      )}

      {(entity as MonsterEntity).session_spawn_limit ? (
        <div
          style={{
            textAlign: 'center',
            color: tokens.accent,
            fontSize: 15,
            margin: '0 0 12px',
            padding: 8,
            background: tokens.surface,
            borderRadius: 5,
            maxWidth: 700,
            marginLeft: 'auto',
            marginRight: 'auto',
          }}
        >
          {ut('ui.detail.session_spawn_limit').replace(
            '{count}',
            String((entity as MonsterEntity).session_spawn_limit)
          )}
        </div>
      ) : null}

      <DebugPanel
        buttons={[
          {
            label: ut('ui.common.debug_on'),
            activeLabel: ut('ui.common.debug_off'),
            active: debug,
            onClick: toggle,
          },
        ]}
      />

      {debug && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            justifyContent: 'center',
            margin: '15px 0',
            padding: 10,
            background: tokens.surface,
            borderRadius: 5,
            fontSize: 13,
            color: tokens.text,
            alignItems: 'center',
          }}
        >
          {!spawnOnly && (
            <>
              <span style={{ color: tokens.muted }}>
                {ut('ui.filter.drop_rate')}：
              </span>
              <select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value)}
                style={{
                  background: tokens.bg,
                  color: tokens.text,
                  border: `1px solid ${tokens.border}`,
                  borderRadius: 4,
                  padding: '2px 6px',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                <option value="">{ut('ui.filter.all')}</option>
                <option value="PVE">{ut('ui.filter.pve')}</option>
                <option value="普通">{ut('ui.filter.normal')}</option>
                <option value="豪客赛">{ut('ui.filter.high_roller')}</option>
                <option value="逆袭赛">{ut('ui.filter.counter_raid')}</option>
              </select>
            </>
          )}
          <label style={{ cursor: 'pointer', userSelect: 'none' }}>
            <input
              type="checkbox"
              checked={hideZeroRate}
              onChange={(e) => setHideZeroRate(e.target.checked)}
              style={{ marginRight: 3, cursor: 'pointer' }}
            />
            {ut(
              spawnOnly
                ? 'ui.filter.hide_zero_spawn_rate'
                : 'ui.filter.hide_zero_rate'
            )}
          </label>
          <MapImageRecognition
            templates={recognitionTemplates}
            enabled={mapRecognitionEnabled}
            onEnabledChange={setMapRecognitionEnabled}
          />
        </div>
      )}

      <GroupFilter
        groups={groupOptions}
        value={activeGroupFilter}
        onChange={setGroupFilter}
      />

      {(page === 'monsters' || page === 'props') &&
        (entity as MonsterEntity | PropsEntity).loot_pools &&
        (entity as MonsterEntity | PropsEntity).loot_pools!.length > 0 && (
          <MonsterDropSwitch
            pools={(entity as MonsterEntity | PropsEntity).loot_pools!}
          />
        )}

      <div
        style={{
          display: 'grid',
          gap: 6,
          gridTemplateColumns: 'repeat(4, 1fr)',
        }}
      >
        {visibleSections.map((sec) => (
          <SectionHeader
            key={sec.sectionKey}
            groupName={sec.groupName}
            hasVisible={
              !hideZeroRate
                ? sec.items.length > 0
                : sec.items.some(({ coords }) =>
                    coords.some((c) => {
                      const match = sec.gdi.find((e) =>
                        labelMatch(c.label || '', e.translation)
                      );
                      if (!match) return true;
                      return spawnOnly
                        ? match.spawn_rate > 0
                        : hasVisibleDropRate(match.drop_rates, modeFilter);
                    })
                  )
            }
          >
            {sec.groupName && (
              <div
                style={{
                  gridColumn: '1 / -1',
                  padding: '5px 0',
                  marginTop: 10,
                  borderBottom: dark
                    ? '2px solid #FFC107'
                    : '2px solid #F57F17',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 10,
                    flexWrap: 'wrap',
                    color: dark ? '#FFC107' : '#F57F17',
                  }}
                >
                  <span
                    style={{
                      fontSize: 22,
                      fontWeight: 'bold',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formatGroupLabel(sec.items[0]?.mod, t, ut) ||
                      sec.groupName}
                  </span>
                  {sec.subLabel ? (
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 'normal',
                        color: tokens.muted,
                      }}
                    >
                      {sec.subLabel}
                    </span>
                  ) : (
                    sec.gdi.length > 0 && (
                      <ReferenceDropRates
                        spawnOnly={spawnOnly}
                        entries={sec.gdi}
                        modeFilter={modeFilter}
                        style={{
                          fontSize: 13,
                          fontWeight: 'normal',
                          color: tokens.muted,
                        }}
                      />
                    )
                  )}
                </div>
              </div>
            )}
            {sec.items.map(({ mapName, mod, coords: rawCoords }) => {
              const mapCoords = hideZeroRate
                ? rawCoords.filter((c) => {
                    const match = sec.gdi.find((e) =>
                      labelMatch(c.label || '', e.translation)
                    );
                    if (!match) return true;
                    return spawnOnly
                      ? match.spawn_rate > 0
                      : hasVisibleDropRate(match.drop_rates, modeFilter);
                  })
                : rawCoords;
              const subPoolRate = subPoolGenerationRate(mapCoords);
              const matchedDropRate = sec.gdi.find((entry) =>
                mapCoords.some((coord) =>
                  labelMatch(coord.label || '', entry.translation)
                )
              );
              const rareModuleSpawnRate = getRareModuleSpawnRate(mod);
              const baseModuleCompositeRate =
                spawnOnly && subPoolRate > 0
                  ? subPoolRate
                  : subPoolRate > 0 && matchedDropRate
                    ? (subPoolRate *
                        (matchedDropRate.drop_rates['豪客赛'] ?? 0)) /
                      100
                    : itemScore({ coords: mapCoords }, sec.gdi);
              const moduleCompositeRate = applyModuleSpawnRate(
                baseModuleCompositeRate,
                mod
              );
              const sx = mod?.size_x ?? 1;
              const sy = mod?.size_y ?? 1;
              const baseRange = mod?.range || Math.max(sx, sy) * 1600;
              const adj = myGetAdj(mapName, mod);
              const range = baseRange + adj.range || 1600;
              const offX = (mod?.offset_x ?? 0) + adj.x;
              const offY = (mod?.offset_y ?? 0) + adj.y;
              if (mapCoords.length === 0) return null;
              const filteredDots = mapCoords.map((c) => ({
                x: c.x,
                y: c.y,
                z: c.z,
                color: '',
              }));
              return (
                <div
                  key={`${sec.sectionKey}-${mapName}`}
                  ref={(element) => mapRef(mapName, element)}
                  style={{
                    minWidth: 0,
                    gridColumn: sx >= 2 ? `span ${sx}` : undefined,
                    gridRow: sy >= 2 ? `span ${sy}` : undefined,
                    background: tokens.surface,
                    border: `1px solid ${tokens.border}`,
                    borderRadius: 5,
                    padding: 8,
                  }}
                >
                  <h3
                    style={{
                      margin: '0 0 6px 0',
                      fontSize: 22,
                      color: tokens.accent,
                      textAlign: 'center',
                      width: '100%',
                      lineHeight: 1.3,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {t(mod?.translation_key, mod?.translation || mapName)}
                    {rareModuleSpawnRate > 0 && (
                      <>
                        {' '}
                        <span
                          style={{
                            marginLeft: 8,
                            fontSize: 13,
                            fontWeight: 'normal',
                            color: tokens.muted,
                          }}
                        >
                          {ut('ui.detail.module_spawn_rate').replace(
                            '{rate}',
                            String(rareModuleSpawnRate)
                          )}
                        </span>
                      </>
                    )}
                    {debug && (
                      <span style={{ color: tokens.muted, fontSize: 11 }}>
                        {' '}
                        ({mapName})
                      </span>
                    )}
                  </h3>
                  {debug && (
                    <div
                      style={{
                        fontSize: 10,
                        color: tokens.muted,
                        textAlign: 'center',
                        marginBottom: 4,
                      }}
                    >
                      {mod?.img_name || mod?.sl_base_name || mapName}.webp |
                      {ut('ui.debug.map_summary')
                        .replace('{count}', String(mapCoords.length))
                        .replace('{range}', String(range))}
                    </div>
                  )}
                  {debug && (
                    <div
                      style={{
                        fontSize: 10,
                        color: tokens.muted,
                        textAlign: 'center',
                        marginBottom: 4,
                        lineHeight: 1.4,
                      }}
                    >
                      {mapCoords[0].file}
                      <br />
                      {ut('ui.debug.transform')
                        .replace('{rotation}', String(mod?.rotate ?? 0))
                        .replace('{x}', String(mod?.offset_x ?? 0))
                        .replace('{y}', String(mod?.offset_y ?? 0))
                        .replace('{sx}', String(sx))
                        .replace('{sy}', String(sy))}
                    </div>
                  )}
                  {(() => {
                    const poolDots = mapCoords.filter(
                      (c) =>
                        (c.point_pool_size ?? 0) > 1 &&
                        (c.point_pool_entries?.length ?? 0) > 0 &&
                        !(c.variant_count && c.variant_count > 1)
                    );
                    if (poolDots.length === 0) return null;
                    const poolEntries = new Map<string, VariantNameEntry>();
                    for (const c of poolDots) {
                      for (const entry of c.point_pool_entries ?? []) {
                        if (!poolEntries.has(entry.name)) {
                          poolEntries.set(entry.name, entry);
                        }
                      }
                    }
                    const poolCount = Math.max(
                      ...poolDots.map((c) => c.point_pool_size ?? 0)
                    );
                    const poolNames = [...poolEntries.values()]
                      .map((entry) => t(entry.translation_key, entry.name))
                      .join(ut('ui.location.map_sep'));
                    return (
                      <div
                        style={{
                          fontSize: 13,
                          color: tokens.muted,
                          textAlign: 'center',
                          marginBottom: 4,
                        }}
                      >
                        {`(${ut('ui.pool.point_pool')
                          .replace('{count}', String(poolCount))
                          .replace('{members}', poolNames)})${
                          poolDots.length > 1
                            ? ` (${ut('ui.detail.position_count').replace('{count}', String(poolDots.length))})`
                            : ''
                        }`}
                      </div>
                    );
                  })()}

                  {visibleMaps.has(mapName) ? (
                    <MapPanel
                      imageSrc={mapImageUrl(mod, Boolean(isDetailTemplate))}
                      sx={sx}
                      sy={sy}
                      dots={filteredDots}
                      offX={offX}
                      offY={offY}
                      adj={adj}
                      range={range}
                      singleCategory
                    />
                  ) : (
                    <div
                      style={{
                        aspectRatio: `${sx} / ${sy}`,
                        backgroundColor: tokens.bg,
                        border: `1px solid ${tokens.border}`,
                        borderRadius: 4,
                      }}
                    />
                  )}
                  {(() => {
                    const g = mod?.group || '';
                    const gdi = entity.group_drop_info?.[g];
                    if (!gdi || gdi.length === 0) return null;
                    const varCoords = mapCoords.filter((c) => c.group_parent);
                    const regCoords = mapCoords.filter((c) => !c.group_parent);
                    const forcedVc = varCoords.find(
                      (c) => c.variant_count && c.variant_count > 1
                    );
                    const hasVariant = !!forcedVc;
                    const regPosCount = new Set(
                      regCoords.map((c) => `${c.x},${c.y},${c.z}`)
                    ).size;
                    const varPosCount = new Set(
                      varCoords.map((c) => `${c.x},${c.y},${c.z}`)
                    ).size;
                    const forcedVcN = hasVariant
                      ? forcedVc!.variant_names?.length
                        ? (forcedVc!.variant_count as number)
                        : varPosCount || 1
                      : 1;
                    const varGpKeys = [
                      ...new Set(
                        mapCoords
                          .map((c) =>
                            c.group_parent && c.sub_group_parent
                              ? `${c.group_parent}::${c.sub_group_parent}`
                              : (c.group_parent ?? '')
                          )
                          .filter(Boolean)
                      ),
                    ];
                    const groupCount = varGpKeys.length || 1;
                    const adjRate = (v: number) =>
                      subPoolRate > 0
                        ? v
                        : hasVariant
                          ? +(
                              v *
                              (1 - (1 - 1 / forcedVcN) ** groupCount)
                            ).toFixed(4)
                          : v;
                    const hasSharedPool = mapCoords.some(
                      (c) => c.sub_pool_entries && c.sub_pool_entries.length > 0
                    );
                    if (!hasVariant && !hasSharedPool) return null;
                    const filteredGdi = gdi.filter((info) =>
                      mapCoords.some(
                        (c) => c.label && labelMatch(c.label, info.translation)
                      )
                    );
                    if (hasVariant && filteredGdi.length === 0) return null;
                    const sameDropRates = (
                      a: Record<string, number>,
                      b: Record<string, number>
                    ) => {
                      const modes = new Set([
                        ...Object.keys(a),
                        ...Object.keys(b),
                      ]);
                      return [...modes].every((mode) => a[mode] === b[mode]);
                    };
                    const hideModes = filteredGdi.every((info) => {
                      const groupInfo = sec.gdi.find(
                        (entry) =>
                          entry.translation === info.translation &&
                          entry.label_type === info.label_type &&
                          entry.label_prefix === info.label_prefix
                      );
                      return (
                        !!groupInfo &&
                        sameDropRates(info.drop_rates, groupInfo.drop_rates)
                      );
                    });
                    return (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '4px 10px',
                          justifyContent: 'center',
                          marginTop: 5,
                          fontSize: 13,
                          color: tokens.text,
                          alignItems: 'center',
                        }}
                      >
                        {filteredGdi.length > 0 && (
                          <ReferenceDropRates
                            spawnOnly={spawnOnly}
                            entries={filteredGdi}
                            modeFilter={modeFilter}
                            adjSpawnRate={adjRate}
                            showPrefix={false}
                            parenModes
                            hideModes={hideModes}
                            labelSeparator=":"
                          />
                        )}
                        {(() => {
                          const linkerGroups = new Map<
                            string,
                            {
                              coords: Coord[];
                              parentKey: string;
                              parentPoolSize: number;
                              poolSize: number;
                              poolEntries: NonNullable<
                                Coord['sub_pool_entries']
                              >;
                            }
                          >();
                          for (const c of mapCoords) {
                            const sgp = c.sub_group_parent;
                            const gp = c.group_parent;
                            if (!sgp || !gp) continue;
                            const key = `${gp}::${sgp}`;
                            if (!linkerGroups.has(key)) {
                              linkerGroups.set(key, {
                                coords: [],
                                parentKey: gp,
                                parentPoolSize: c.parent_pool_size ?? 0,
                                poolSize: c.sub_pool_size ?? 0,
                                poolEntries: c.sub_pool_entries ?? [],
                              });
                            }
                            linkerGroups.get(key)!.coords.push(c);
                          }
                          if (linkerGroups.size > 0) {
                            const describedParents = new Set<string>();
                            return [...linkerGroups.entries()].map(([, g]) => {
                              const uniquePos = new Set(
                                g.coords.map((c) => `${c.x},${c.y},${c.z}`)
                              ).size;
                              const showParentPool =
                                g.parentPoolSize > 1 &&
                                !describedParents.has(g.parentKey);
                              describedParents.add(g.parentKey);
                              return (
                                <span
                                  key={g.poolEntries
                                    .map((e) => e.name)
                                    .join(',')}
                                  style={{ color: tokens.muted }}
                                >
                                  {showParentPool && (
                                    <>
                                      {ut(
                                        'ui.detail.parent_pool_select'
                                      ).replace(
                                        '{count}',
                                        String(g.parentPoolSize)
                                      )}{' '}
                                    </>
                                  )}
                                  (
                                  {ut('ui.detail.shared_pool').replace(
                                    '{members}',
                                    g.poolEntries
                                      .map((entry) =>
                                        t(entry.translation_key, entry.name)
                                      )
                                      .join(ut('ui.location.map_sep'))
                                  )}
                                  {uniquePos > 1
                                    ? ` · ${ut('ui.detail.position_count').replace('{count}', String(uniquePos))}`
                                    : ''}
                                  )
                                </span>
                              );
                            });
                          }
                          const vc = forcedVc!;
                          const names = vc.variant_names ?? [];
                          const parts: string[] = [];
                          if (regPosCount > 0) {
                            parts.push(
                              `(${ut('ui.detail.position_count').replace('{count}', String(regPosCount))})`
                            );
                          }
                          if (varPosCount > 0) {
                            if (names.length > 0) {
                              const isCurrent = (
                                entry: (typeof names)[number]
                              ) =>
                                (entity.translation_key &&
                                  entry.translation_key ===
                                    entity.translation_key) ||
                                entry.name === entity.name;
                              const orderedNames = [
                                ...names.filter(isCurrent),
                                ...names.filter((entry) => !isCurrent(entry)),
                              ];
                              const nameStr = orderedNames
                                .map((entry) =>
                                  t(entry.translation_key, entry.name)
                                )
                                .join(ut('ui.location.map_sep'));
                              parts.push(
                                `(${nameStr}${ut('ui.detail.pool_select')
                                  .replace('{count}', String(names.length))
                                  .replace('{positions}', '1')})${
                                  varPosCount > 1
                                    ? ` (${ut('ui.detail.position_count').replace('{count}', String(varPosCount))})`
                                    : ''
                                }`
                              );
                            } else {
                              const groupPosCount = new Set(
                                varCoords.map((c) => c.group_parent)
                              ).size;
                              parts.push(
                                groupPosCount === 1
                                  ? `(${ut('ui.detail.pool_positions')
                                      .replace('{count}', String(varPosCount))
                                      .replace('{select}', '1')})`
                                  : `(${ut('ui.detail.position_count').replace('{count}', String(varPosCount))})`
                              );
                            }
                          }
                          return (
                            <span style={{ color: tokens.muted }}>
                              {parts.join(' ')}
                            </span>
                          );
                        })()}
                      </div>
                    );
                  })()}
                  <CompositeRate
                    labelKey={
                      spawnOnly ? 'ui.detail.composite_spawn_rate' : undefined
                    }
                    rate={moduleCompositeRate}
                    spawnRate={spawnOnly ? undefined : subPoolRate}
                  />
                  {debug && (
                    <div
                      style={{
                        fontSize: 11,
                        color: tokens.muted,
                        marginTop: 4,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          gap: 4,
                          alignItems: 'center',
                        }}
                      >
                        <span style={{ color: tokens.muted }}>
                          {ut('ui.debug.range')}
                        </span>
                        <button
                          onClick={() =>
                            setAdj(
                              mapName,
                              'range',
                              Math.round(range / 2) - baseRange
                            )
                          }
                          style={ctrlBtn}
                        >
                          ÷2
                        </button>
                        <input
                          type="number"
                          value={range}
                          onChange={(e) =>
                            setAdj(
                              mapName,
                              'range',
                              Number(e.target.value) - baseRange
                            )
                          }
                          style={ctrlInput}
                          step={100}
                        />
                        <button
                          onClick={() =>
                            setAdj(mapName, 'range', range * 2 - baseRange)
                          }
                          style={ctrlBtn}
                        >
                          x2
                        </button>
                        <span
                          style={{
                            color: tokens.muted,
                            fontSize: 12,
                            marginLeft: 4,
                          }}
                        >
                          ↻{adj.rotate}
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          gap: 4,
                          alignItems: 'center',
                        }}
                      >
                        <span style={{ color: tokens.muted }}>
                          {ut('ui.debug.offset')}
                        </span>
                        <button
                          onClick={() => setAdj(mapName, 'y', adj.y - 50)}
                          style={ctrlBtn}
                        >
                          ↑
                        </button>
                        <button
                          onClick={() => setAdj(mapName, 'y', adj.y + 50)}
                          style={ctrlBtn}
                        >
                          ↓
                        </button>
                        <button
                          onClick={() => setAdj(mapName, 'x', adj.x - 50)}
                          style={ctrlBtn}
                        >
                          ←
                        </button>
                        <button
                          onClick={() => setAdj(mapName, 'x', adj.x + 50)}
                          style={ctrlBtn}
                        >
                          →
                        </button>
                        <span style={{ color: tokens.muted, marginLeft: 8 }}>
                          X:
                        </span>
                        <input
                          type="number"
                          value={offX}
                          onChange={(e) =>
                            setAdj(
                              mapName,
                              'x',
                              Number(e.target.value) - (mod?.offset_x ?? 0)
                            )
                          }
                          style={ctrlInput}
                          step={10}
                        />
                        <span style={{ color: tokens.muted }}>Y:</span>
                        <input
                          type="number"
                          value={offY}
                          onChange={(e) =>
                            setAdj(
                              mapName,
                              'y',
                              Number(e.target.value) - (mod?.offset_y ?? 0)
                            )
                          }
                          style={ctrlInput}
                          step={10}
                        />
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          gap: 4,
                          alignItems: 'center',
                        }}
                      >
                        <button
                          onClick={() =>
                            setAdj(
                              mapName,
                              'rotate',
                              ((adj.rotate ?? 0) + 90) % 360
                            )
                          }
                          style={ctrlBtn}
                        >
                          ↻ {ut('ui.debug.rotate')}
                        </button>
                        <button
                          onClick={() =>
                            setAdj(mapName, 'mirrorX', !adj.mirrorX)
                          }
                          style={{
                            ...ctrlBtn,
                            background: adj.mirrorX ? '#4CAF50' : '#555',
                          }}
                        >
                          ⇄ {ut('ui.debug.mirror_horizontal')}
                        </button>
                        <button
                          onClick={() =>
                            setAdj(mapName, 'mirrorY', !adj.mirrorY)
                          }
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
                              delete n[mapName];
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
              );
            })}
          </SectionHeader>
        ))}
      </div>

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
        <strong>{ut('ui.detail.color_legend')}</strong>
        <span
          style={{
            display: 'inline-block',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: '#00ffff',
            marginRight: 3,
          }}
        ></span>{' '}
        {ut('ui.detail.z_above_ground')}
        <span
          style={{
            display: 'inline-block',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: '#ffff00',
            margin: '0 3px 0 12px',
          }}
        ></span>{' '}
        {ut('ui.detail.z_normal_height')}
        <span
          style={{
            display: 'inline-block',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: '#ff4444',
            margin: '0 3px 0 12px',
          }}
        ></span>{' '}
        {ut('ui.detail.z_below_ground')}
        <br />
        <LocationStats
          count={bottomCount}
          mapKeys={[...bottomMapsSet]}
          modules={modules}
        />
      </div>

      {debug &&
        (() => {
          const rows = coords.map((c, i) => {
            const mod = modules.get(c.map);
            const g = mod?.group || '';
            const rowKey = `${c.file}-${i}`;
            return {
              key: rowKey,
              group: formatGroupLabel(mod, t, ut) || g,
              groupKey: g,
              monster: {
                name: name || '',
                translation: name || '',
                color: tokens.accent,
              },
              file: c.file,
              mapName: c.map,
              mapLabel: t(mod?.translation_key, mod?.translation || c.map),
              label: c.label || '',
              x: c.x,
              y: c.y,
              z: c.z,
              hidden: hiddenRows.has(rowKey),
            };
          });
          function batchToggle(pred: (r: (typeof rows)[number]) => boolean) {
            const matched = rows.filter(pred);
            if (matched.length === 0) return;
            const allHidden = matched.every((r) => r.hidden);
            for (const r of matched) toggleRow(r.key, allHidden);
          }
          return (
            <DebugCoordTable
              rows={rows}
              onToggleRow={toggleRow}
              onToggleGroup={(gk) => batchToggle((r) => r.groupKey === gk)}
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
    </div>
  );
}
