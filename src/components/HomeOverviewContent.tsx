import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

import type { HomeOverview } from "@/features/stats/logic/overview";
import {
  formatConsumptionParts,
  formatKmParts,
  formatPricePerLiter,
  formatPricePerLiterTextParts,
} from "@/lib/format";
import { useIsLargeFont } from "@/lib/fontScale";
import { LIST_BOTTOM_PADDING, spacing } from "@/lib/theme";

import { HomeSummaryCard } from "./HomeSummaryCard";
import { KpiTile } from "./KpiTile";

/** Shown instead of a value that does not exist (no interval, no refueling this month). */
const NO_VALUE = "–";

type Props = { overview: HomeOverview };

/** Hero card and the three key figures of the home screen (M8). */
export function HomeOverviewContent({ overview }: Props) {
  const { t } = useTranslation();
  const { current, previous, averageConsumptionMlPer100Km: consumption } = overview;
  const price = current.avgPricePerLiterTenthCents;
  const noData = t("home.noData");
  // Side by side the tiles break words at a large system font, so they stack then.
  const stacked = useIsLargeFont();
  const tileStyle = stacked ? undefined : styles.tile;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <HomeSummaryCard
        current={current}
        costDifferenceCents={overview.costDifferenceCents}
        hasPreviousMonth={previous.refuelingCount > 0}
      />
      <View style={stacked ? styles.kpisStacked : styles.kpisRow}>
        {consumption === null ? (
          <KpiTile
            style={tileStyle}
            label={t("home.consumption")}
            value={NO_VALUE}
            spokenValue={noData}
          />
        ) : (
          <KpiTile
            style={tileStyle}
            label={t("home.consumption")}
            {...formatConsumptionParts(consumption)}
            spokenValue={t("home.consumptionSpoken", {
              value: formatConsumptionParts(consumption).value,
            })}
          />
        )}
        <KpiTile
          style={tileStyle}
          label={t("home.distance")}
          {...formatKmParts(current.distanceKm)}
        />
        {price === null ? (
          <KpiTile
            style={tileStyle}
            label={t("home.price")}
            value={NO_VALUE}
            spokenValue={noData}
          />
        ) : (
          <KpiTile
            style={tileStyle}
            label={t("home.price")}
            {...formatPricePerLiterTextParts(price)}
            spokenValue={formatPricePerLiter(price).accessibilityLabel}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing("space-3"),
    padding: spacing("space-4"),
    paddingBottom: LIST_BOTTOM_PADDING,
  },
  kpisRow: { flexDirection: "row", gap: spacing("space-3") },
  kpisStacked: { gap: spacing("space-3") },
  tile: { flex: 1 },
});
