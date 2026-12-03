import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text, TouchableRipple } from "react-native-paper";

import { type Badge, bestBadge, TREND_STYLE, trendLabel } from "@/components/insightBadges";
import { StatusBadge } from "@/components/StatusBadge";
import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import type { Refueling } from "@/features/refuelings/types";
import {
  formatConsumption,
  formatDayShort,
  formatEuro,
  formatLiters,
  formatPricePerLiter,
  formatPricePerLiterText,
  joinDetails,
  toSpokenText,
} from "@/lib/format";
import { ICON_SIZE, radius, spacing, useAppTheme } from "@/lib/theme";

/** Design-system.md → EntryListItem: at least 72 dp high. */
const ROW_MIN_HEIGHT = 72;
const AVATAR_SIZE = 40;

type Props = {
  refueling: Refueling;
  /** Result of the full-tank method for this refueling; undefined or "start" shows no badge. */
  consumption: RefuelingConsumption | undefined;
  /** Trend against the vehicle average and best value (#298); undefined with fewer than two intervals. */
  insight: ConsumptionInsight | undefined;
  /** Cheaper per liter than the average of its month (M13): shows the "Schnäppchen" badge. */
  isBargain: boolean;
  onPress: () => void;
};

/** One refueling in the history (mockup 7.5): station, date · liters · price, total and consumption. */
export function RefuelingListItem({ refueling, consumption, insight, isBargain, onPress }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const date = formatDayShort(refueling.refueledOn);
  const liters = formatLiters(refueling.volumeMl);
  const total = formatEuro(refueling.totalCents);
  const bargain: Badge | null = isBargain
    ? { icon: "tag-outline", label: t("history.bargain"), tone: "success" }
    : null;
  const badges = [consumptionBadge(consumption, insight, t), bestBadge(insight, t), bargain].filter(
    (badge) => badge !== null,
  );

  // One label for the row, so TalkBack does not read its parts one by one.
  const spokenParts = [
    t("history.itemLabel", {
      station: refueling.stationName,
      date,
      liters,
      price: formatPricePerLiter(refueling.pricePerLiterTenthCents).accessibilityLabel,
      total,
    }),
    ...badges.map((badge) => badge.label),
    // The visible trend is only an arrow on the value badge; TalkBack reads it as text.
    insight ? trendLabel(insight.trend, t) : null,
  ];
  const label = toSpokenText(joinDetails(spokenParts));

  return (
    <TouchableRipple
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t("history.itemHint")}
    >
      <View style={styles.row}>
        <View style={[styles.avatar, { backgroundColor: colors.surfaceVariant }]}>
          <Icon source="gas-station-outline" size={ICON_SIZE} color={colors.onSurface} />
        </View>
        <View style={styles.texts}>
          <Text variant="titleMedium" numberOfLines={2}>
            {refueling.stationName}
          </Text>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {joinDetails([
              date,
              liters,
              formatPricePerLiterText(refueling.pricePerLiterTenthCents),
            ])}
          </Text>
          {/* Under the details, not next to the total: a wide badge would squeeze them to a second line. */}
          {badges.length > 0 && (
            <View style={styles.badges}>
              {badges.map((badge) => (
                <StatusBadge key={badge.label} {...badge} />
              ))}
            </View>
          )}
        </View>
        <Text variant="titleMedium">{total}</Text>
      </View>
    </TouchableRipple>
  );
}

/**
 * The consumption badge of a row, or null where there is nothing to say (first full refueling).
 * With an insight the value badge carries the trend as arrow and tone (design-system.md → Badge).
 */
function consumptionBadge(
  consumption: RefuelingConsumption | undefined,
  insight: ConsumptionInsight | undefined,
  t: ReturnType<typeof useTranslation>["t"],
): Badge | null {
  switch (consumption?.kind) {
    case "interval":
      return {
        ...(insight ? TREND_STYLE[insight.trend] : { icon: "speedometer", tone: "neutral" }),
        label: formatConsumption(consumption.mlPer100Km),
      };
    case "partial":
      return { icon: "circle-half-full", label: t("history.partial"), tone: "warning" };
    case "notCounted":
      return { icon: "minus-circle-outline", label: t("history.notCounted"), tone: "neutral" };
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-3"),
    minHeight: ROW_MIN_HEIGHT,
    paddingHorizontal: spacing("space-4"),
    paddingVertical: spacing("space-3"),
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: radius("radius-full"),
    alignItems: "center",
    justifyContent: "center",
  },
  texts: { flex: 1, gap: spacing("space-1") },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: spacing("space-1") },
});
