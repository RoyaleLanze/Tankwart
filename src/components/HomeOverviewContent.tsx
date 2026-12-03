import { useTranslation } from "react-i18next";
import { ScrollView, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import type { Refueling } from "@/features/refuelings/types";
import type { HomeOverview } from "@/features/stats/logic/overview";
import {
  formatConsumptionParts,
  formatKmParts,
  formatPricePerLiter,
  formatPricePerLiterTextParts,
  NO_VALUE,
} from "@/lib/format";
import { HOME_KPI_STACK_SCALE, useIsFontScaleFrom } from "@/lib/fontScale";
import { LIST_BOTTOM_PADDING, spacing } from "@/lib/theme";

import { HomeLastRefuelingCard } from "./HomeLastRefuelingCard";
import { HomeSummaryCard } from "./HomeSummaryCard";
import { KpiTile } from "./KpiTile";

type Props = {
  overview: HomeOverview;
  /** The latest refueling; its card is left out without one. */
  latest: Refueling | undefined;
  onOpenRefueling: (id: string) => void;
};

/** Hero card, the three key figures and the last refueling of the home screen (M8). */
export function HomeOverviewContent({ overview, latest, onOpenRefueling }: Props) {
  const { t } = useTranslation();
  const { current, previous, averageConsumptionMlPer100Km: consumption } = overview;
  const price = current.avgPricePerLiterTenthCents;
  // Side by side the tiles break numbers and words at a large system font, so they stack then.
  const stacked = useIsFontScaleFrom(HOME_KPI_STACK_SCALE);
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
          <NoValueTile
            style={tileStyle}
            label={t("home.consumption")}
            spokenLabel={t("home.consumptionSpokenLabel")}
            hint={t("home.consumptionNoData")}
          />
        ) : (
          <KpiTile
            style={tileStyle}
            label={t("home.consumption")}
            spokenLabel={t("home.consumptionSpokenLabel")}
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
          <NoValueTile
            style={tileStyle}
            label={t("home.price")}
            spokenLabel={t("home.priceSpokenLabel")}
            hint={t("home.priceNoData")}
          />
        ) : (
          <KpiTile
            style={tileStyle}
            label={t("home.price")}
            spokenLabel={t("home.priceSpokenLabel")}
            {...formatPricePerLiterTextParts(price)}
            spokenValue={formatPricePerLiter(price).accessibilityLabel}
          />
        )}
      </View>
      {latest && (
        <HomeLastRefuelingCard refueling={latest} onPress={() => onOpenRefueling(latest.id)} />
      )}
    </ScrollView>
  );
}

/** A tile without a value: the dash, and in the unit line why there is none. */
function NoValueTile({
  label,
  spokenLabel,
  hint,
  style,
}: {
  label: string;
  spokenLabel: string;
  hint: string;
  style: StyleProp<ViewStyle>;
}) {
  return (
    <KpiTile
      style={style}
      label={label}
      spokenLabel={spokenLabel}
      value={NO_VALUE}
      unit={hint}
      spokenValue={hint}
    />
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
