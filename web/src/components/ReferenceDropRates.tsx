import { useLocale } from '../i18n/useLocale';
import {
  formatDropRateEntryLabel,
  formatDropRateModeSegments,
  formatDropRateSuffix,
  type DropRateEntry,
} from '../utils/dropRate';

export type { DropRateEntry };

interface ReferenceDropRatesProps {
  entries: DropRateEntry[];
  spawnOnly?: boolean;
  modeFilter?: string;
  adjSpawnRate?: (v: number) => number;
  /** show「参考爆率：」prefix (group header); false for module legend */
  showPrefix?: boolean;
  /** wrap mode list in () when single spawn_rate (module style) */
  parenModes?: boolean;
  /** hide mode rates when they duplicate the map group reference */
  hideModes?: boolean;
  labelSeparator?: string;
  style?: React.CSSProperties;
  entryStyle?: React.CSSProperties;
}

export default function ReferenceDropRates({
  entries,
  spawnOnly = false,
  modeFilter,
  adjSpawnRate,
  showPrefix = true,
  parenModes = false,
  hideModes = false,
  labelSeparator,
  style,
  entryStyle,
}: ReferenceDropRatesProps) {
  const { t, ut } = useLocale();
  if (!entries.length) return null;
  const singleDrawEntries = spawnOnly
    ? entries.flatMap((entry) => {
        const rates = formatDropRateModeSegments(entry.drop_rates, t, ut, {
          modeFilter,
        });
        return rates ? [{ entry, rates }] : [];
      })
    : [];

  return (
    <span style={style}>
      {showPrefix
        ? ut(spawnOnly ? 'ui.detail.ref_spawn_rate' : 'ui.detail.ref_rate')
        : null}
      {entries.map((info, gi) => (
        <span
          key={gi}
          style={{
            display: 'inline-block',
            marginRight: 8,
            ...entryStyle,
          }}
        >
          {formatDropRateEntryLabel(info, t, ut)}
          {labelSeparator}
          {formatDropRateSuffix(info, t, ut, {
            modeFilter,
            adjSpawnRate,
            parenModes,
            hideModes: spawnOnly || hideModes,
          })}
        </span>
      ))}
      {showPrefix && singleDrawEntries.length > 0 && (
        <span style={{ display: 'block' }}>
          {ut('ui.detail.single_draw_rate')}
          {singleDrawEntries.map(({ entry, rates }) => (
            <span
              key={entry.translation}
              style={{ display: 'inline-block', marginRight: 8 }}
            >
              {formatDropRateEntryLabel(entry, t, ut)}
              {rates}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}
