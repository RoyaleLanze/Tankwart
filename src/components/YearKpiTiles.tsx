import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import type { PeriodStats } from "@/features/stats/logic/period";
import {
  formatConsumptionParts,
  formatConsumptionSpoken,
  formatEuroParts,
  formatEuroSpoken,
  formatKmParts,
  formatKmSpoken,
  formatPricePerLiterSpoken,
  formatPricePerLiterTextParts,
  type ValueWithUnit,
} from "@/lib/format";
import { useIsLargeFont } from "@/lib/fontScale";
import { spacing } from "@/lib/theme";

import { KpiTile } from "./KpiTile";
import { NoValueTile } from "./NoValueTile";

type Props = {
  year: number;
  /** The figures of the whole year; a year without refuelings has none. */
  total: PeriodStats;
};

type Figure = ValueWithUnit & { spokenValue?: string };
type Tile = {
  label: string;
  spokenLabel?: string;
  /** Null without a value; `noValueHint` then says why. */
  figure: Figure | null;
  noValueHint: string;
};

/** The four key figures of the year (M12): 2 x 2, one per row at a large font. */
export function YearKpiTiles({ year, total }: Props) {
  const { t } = useTranslation();
  // Side by side the tiles run past the screen edge at a large system font (issue #55).
  const stacked = useIsLargeFont();
  const hasRefuelings = total.refuelingCount > 0;
  const price = total.avgPricePerLiterTenthCents;
  const consumption = total.consumptionMlPer100Km;
  const noRefueling = t("common.noRefueling");

  const tiles: Tile[] = [
    {
      label: t("yearChart.tileSpending", { year }),
      figure: hasRefuelings
        ? { ...formatEuroParts(total.totalCents), spokenValue: formatEuroSpoken(total.totalCents) }
        : null,
      noValueHint: noRefueling,
    },
    {
      label: t("yearChart.tileDistance", { year }),
      spokenLabel: t("yearChart.tileDistanceSpokenLabel", { year }),
      figure: hasRefuelings
        ? { ...formatKmParts(total.distanceKm), spokenValue: formatKmSpoken(total.distanceKm) }
        : null,
      noValueHint: noRefueling,
    },
    {
      label: t("yearChart.tilePrice", { year }),
      spokenLabel: t("yearChart.tilePriceSpokenLabel", { year }),
      // Plain text without superscript, like the other tiles (design-system.md → KpiTile).
      figure:
        price === null
          ? null
          : {
              ...formatPricePerLiterTextParts(price),
              spokenValue: formatPricePerLiterSpoken(price),
            },
      noValueHint: noRefueling,
    },
    {
      label: t("yearChart.tileConsumption", { year }),
      spokenLabel: t("yearChart.tileConsumptionSpokenLabel", { year }),
      figure:
        consumption === null
          ? null
          : {
              ...formatConsumptionParts(consumption),
              spokenValue: formatConsumptionSpoken(consumption),
            },
      noValueHint: hasRefuelings ? t("common.tooFewData") : noRefueling,
    },
  ];

  // Equal widths side by side; stacked tiles already fill the width (flex: 1 would collapse their height).
  const tileStyle = stacked ? undefined : styles.tile;
  const rows = stacked ? tiles.map((tile) => [tile]) : [tiles.slice(0, 2), tiles.slice(2)];

  return (
    <View style={styles.grid}>
      {rows.map((row) => (
        <View key={row[0].label} style={stacked ? undefined : styles.row}>
          {row.map(({ label, spokenLabel, figure, noValueHint }) =>
            figure === null ? (
              <NoValueTile
                key={label}
                style={tileStyle}
                label={label}
                spokenLabel={spokenLabel}
                hint={noValueHint}
              />
            ) : (
              <KpiTile
                key={label}
                style={tileStyle}
                label={label}
                spokenLabel={spokenLabel}
                {...figure}
              />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: spacing("space-3") },
  row: { flexDirection: "row", gap: spacing("space-3") },
  tile: { flex: 1 },
});
