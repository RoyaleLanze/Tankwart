import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

import type { Refueling } from "@/features/refuelings/types";
import type { ConsumptionReason, HomeOverview } from "@/features/stats/logic/overview";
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

import { HomeLastRefuelingCard } from "./HomeLastRefuelingCard";
import { HomeRangeLine } from "./HomeRangeLine";
import { HomeSummaryCard } from "./HomeSummaryCard";
import { KpiTile } from "./KpiTile";
import { NoValueTile } from "./NoValueTile";

type Props = {
  overview: HomeOverview;
  /** The latest refueling; its card is left out without one. */
  latest: Refueling | undefined;
  /** Estimated range of a full tank, null without an average consumption. */
  rangeKm: number | null;
  onOpenRefueling: (id: string) => void;
};

const CONSUMPTION_REASON_KEYS = {
  noRefueling: "common.noRefueling",
  noneInWindow: "home.noRefuelingInWindow",
  tooFewData: "common.tooFewData",
} as const satisfies Record<ConsumptionReason, string>;

/** Hero card, the three key figures, the range line and the last refueling of the home screen (M8). */
export function HomeOverviewContent({ overview, latest, rangeKm, onOpenRefueling }: Props) {
  const { t } = useTranslation();
  const { current, previous, averageConsumptionMlPer100Km: consumption } = overview;
  const price = current.avgPricePerLiterTenthCents;
  // Side by side the tiles break numbers and words at a large system font, so they stack then.
  const stacked = useIsFontScaleFrom(HOME_KPI_STACK_SCALE);
  const tileProps = { layout: "valueFirst", style: stacked ? undefined : styles.tile } as const;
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
      {latest && (
        <HomeLastRefuelingCard refueling={latest} onPress={() => onOpenRefueling(latest.id)} />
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
  kpisRow: { flexDirection: "row", gap: spacing("space-3") },
  kpisStacked: { gap: spacing("space-3") },
  tile: { flex: 1 },
});
