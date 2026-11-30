import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

import type { HomeOverview } from "@/features/stats/logic/overview";
import { formatConsumption, formatKm, formatPricePerLiterText } from "@/lib/format";
import { spacing } from "@/lib/theme";

import { HomeSummaryCard } from "./HomeSummaryCard";
import { KpiTile } from "./KpiTile";

/** design-system.md: lists keep 88 dp free at the bottom, so the FAB hides no content. */
const SCROLL_BOTTOM_PADDING = 88;
/** Shown instead of a value that does not exist (no interval, no refueling this month). */
const NO_VALUE = "–";

type Props = { overview: HomeOverview };

/** Hero card and the three key figures of the home screen (M8). */
export function HomeOverviewContent({ overview }: Props) {
  const { t } = useTranslation();
  const { current, previous, averageConsumptionMlPer100Km: consumption } = overview;
  const price = current.avgPricePerLiterTenthCents;
  const noData = t("home.noData");

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <HomeSummaryCard
        current={current}
        costDifferenceCents={overview.costDifferenceCents}
        hasPreviousMonth={previous.refuelingCount > 0}
      />
      <View style={styles.kpis}>
        <KpiTile
          label={t("home.consumption")}
          value={consumption === null ? NO_VALUE : formatConsumption(consumption)}
          spokenValue={consumption === null ? noData : undefined}
        />
        <KpiTile label={t("home.distance")} value={formatKm(current.distanceKm)} />
        <KpiTile
          label={t("home.price")}
          value={price === null ? NO_VALUE : formatPricePerLiterText(price)}
          spokenValue={price === null ? noData : undefined}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing("space-3"),
    padding: spacing("space-4"),
    paddingBottom: SCROLL_BOTTOM_PADDING,
  },
  kpis: { flexDirection: "row", gap: spacing("space-3") },
});
