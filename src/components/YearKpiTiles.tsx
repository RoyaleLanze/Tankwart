import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import type { PeriodStats } from "@/features/stats/logic/period";
import {
  formatConsumptionParts,
  formatEuroParts,
  formatKmParts,
  formatPricePerLiter,
  formatPricePerLiterTextParts,
  NO_VALUE,
  type ValueWithUnit,
} from "@/lib/format";
import { useIsLargeFont } from "@/lib/fontScale";
import { spacing } from "@/lib/theme";

import { KpiTile } from "./KpiTile";

type Props = {
  year: number;
  /** The figures of the whole year; a year without refuelings has none. */
  total: PeriodStats;
};

type Figure = ValueWithUnit & { spokenValue?: string };

/** The four key figures of the year as a 2 × 2 grid, at a large system font one below the other, independent of the metric switch (M12). */
export function YearKpiTiles({ year, total }: Props) {
  const { t } = useTranslation();
  // Side by side the tiles run past the screen edge at a large system font (issue #55).
  const stacked = useIsLargeFont();
  const hasRefuelings = total.refuelingCount > 0;
  const price = total.avgPricePerLiterTenthCents;
  const consumption = total.consumptionMlPer100Km;

  const tiles: { label: string; figure: Figure | null }[] = [
    {
      label: t("yearChart.tileSpending", { year }),
      figure: hasRefuelings ? formatEuroParts(total.totalCents) : null,
    },
    {
      label: t("yearChart.tileDistance", { year }),
      figure: hasRefuelings ? formatKmParts(total.distanceKm) : null,
    },
    {
      label: t("yearChart.tilePrice", { year }),
      // Plain text without superscript: PriceTag is not allowed on surface-variant (design-system.md).
      figure:
        price === null
          ? null
          : {
              ...formatPricePerLiterTextParts(price),
              spokenValue: formatPricePerLiter(price).accessibilityLabel,
            },
    },
    {
      label: t("yearChart.tileConsumption", { year }),
      figure:
        consumption === null
          ? null
          : {
              ...formatConsumptionParts(consumption),
              spokenValue: t("home.consumptionSpoken", {
                value: formatConsumptionParts(consumption).value,
              }),
            },
    },
  ];

  return (
    <View style={styles.grid}>
      {(stacked ? tiles.map((tile) => [tile]) : [tiles.slice(0, 2), tiles.slice(2)]).map((row) => (
        <View key={row[0].label} style={stacked ? undefined : styles.row}>
          {row.map(({ label, figure }) =>
            figure === null ? (
              <KpiTile
                key={label}
                label={label}
                value={NO_VALUE}
                spokenValue={t("yearChart.noValue")}
              />
            ) : (
              <KpiTile key={label} label={label} {...figure} />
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
});
