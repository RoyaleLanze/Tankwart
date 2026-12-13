import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import type { ListedRefueling } from "@/features/refuelings/types";
import type { ManufacturerComparison } from "@/features/stats/logic/manufacturerComparison";
import type { ConsumptionReason, HomeOverview } from "@/features/stats/logic/overview";
import type { StatsEntry } from "@/features/stats/logic/period";
import {
  formatConsumptionParts,
  formatConsumptionSpoken,
  formatKmParts,
  formatKmSpoken,
  formatPricePerLiterSpoken,
  formatPricePerLiterTextParts,
} from "@/lib/format";
import { HOME_KPI_STACK_SCALE, useIsFontScaleFrom } from "@/lib/fontScale";
import { LIST_BOTTOM_PADDING, spacing } from "@/lib/theme";

import { HomeRangeLine } from "./HomeRangeLine";
import { HomeRecentRefuelings } from "./HomeRecentRefuelings";
import { HomeSummaryCard } from "./HomeSummaryCard";
import { KpiTile } from "./KpiTile";
import { ManufacturerComparisonLine } from "./ManufacturerComparisonLine";
import { manufacturerComparisonView } from "./manufacturerComparisonView";
import { NoValueTile } from "./NoValueTile";

type Props = {
  overview: HomeOverview;
  /** Estimated range of a full tank, null without an average consumption. */
  rangeKm: number | null;
  /** The average against the manufacturer figure; null without either of them. */
  manufacturerComparison: ManufacturerComparison | null;
  /** The newest refuelings for the "Zuletzt getankt" rows, newest first. */
  recent: readonly StatsEntry<ListedRefueling>[];
  insights: ReadonlyMap<string, ConsumptionInsight> | undefined;
  bargains: ReadonlySet<string> | undefined;
  onOpenRefueling: (id: string) => void;
  onOpenHistory: () => void;
};

const CONSUMPTION_REASON_KEYS = {
  noRefueling: "common.noRefueling",
  noneInWindow: "home.noRefuelingInWindow",
  tooFewData: "common.tooFewData",
} as const satisfies Record<ConsumptionReason, string>;

/** Hero card, the three key figures, the range line and the latest refuelings of the home screen (M8). */
export function HomeOverviewContent({
  overview,
  rangeKm,
  manufacturerComparison,
  recent,
  insights,
  bargains,
  onOpenRefueling,
  onOpenHistory,
}: Props) {
  const { t } = useTranslation();
  const { current, previous, averageConsumptionMlPer100Km: consumption } = overview;
  const price = current.avgPricePerLiterTenthCents;
  // Side by side the tiles break numbers and words at a large system font, so they stack then.
  const stacked = useIsFontScaleFrom(HOME_KPI_STACK_SCALE);
  const tileProps = { layout: "valueFirst", style: stacked ? undefined : styles.tile } as const;
  const comparisonView =
    manufacturerComparison && manufacturerComparisonView(manufacturerComparison, t);
  const noConsumptionHint = t(CONSUMPTION_REASON_KEYS[overview.consumptionReason]);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <HomeSummaryCard
        current={current}
        previous={previous}
        costDifferenceCents={overview.costDifferenceCents}
      />
      <View style={stacked ? styles.kpisStacked : styles.kpisRow}>
        {consumption === null ? (
          <NoValueTile
            {...tileProps}
            icon="speedometer"
            label={t("home.consumption")}
            spokenLabel={t("home.consumptionSpokenLabel")}
            hint={noConsumptionHint}
          />
        ) : (
          <KpiTile
            {...tileProps}
            icon="speedometer"
            label={t("home.consumption")}
            spokenLabel={t("home.consumptionSpokenLabel")}
            {...formatConsumptionParts(consumption)}
            spokenValue={formatConsumptionSpoken(consumption)}
            footer={comparisonView && <ManufacturerComparisonLine view={comparisonView} />}
            spokenFooter={comparisonView?.spokenText}
          />
        )}
        <KpiTile
          {...tileProps}
          icon="road-variant"
          label={t("home.distance")}
          spokenLabel={t("home.distanceSpokenLabel")}
          {...formatKmParts(current.distanceKm)}
          spokenValue={formatKmSpoken(current.distanceKm)}
        />
        {price === null ? (
          <NoValueTile
            {...tileProps}
            icon="tag-outline"
            label={t("home.price")}
            spokenLabel={t("home.priceSpokenLabel")}
            hint={t("common.noRefueling")}
          />
        ) : (
          <KpiTile
            {...tileProps}
            icon="tag-outline"
            label={t("home.price")}
            spokenLabel={t("home.priceSpokenLabel")}
            {...formatPricePerLiterTextParts(price)}
            spokenValue={formatPricePerLiterSpoken(price)}
          />
        )}
      </View>
      <HomeRangeLine rangeKm={rangeKm} />
      {recent.length > 0 && (
        <View style={styles.fullWidth}>
          <HomeRecentRefuelings
            entries={recent}
            insights={insights}
            bargains={bargains}
            onOpenRefueling={onOpenRefueling}
            onOpenHistory={onOpenHistory}
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing("space-3"),
    padding: spacing("space-4"),
    paddingBottom: LIST_BOTTOM_PADDING,
  },
  // The timeline rows bring their own side padding, so they reach out of the 16 dp content padding.
  fullWidth: { marginHorizontal: -spacing("space-4") },
  kpisRow: { flexDirection: "row", gap: spacing("space-3") },
  kpisStacked: { gap: spacing("space-3") },
  tile: { flex: 1 },
});
