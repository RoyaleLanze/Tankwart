import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text, TouchableRipple } from "react-native-paper";

import { type Badge, bestBadge, consumptionBadge, trendLabel } from "@/components/insightBadges";
import { StatusBadge } from "@/components/StatusBadge";
import { type RailPosition, TimelineRail } from "@/components/TimelineRail";
import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import type { Refueling } from "@/features/refuelings/types";
import {
  DETAILS_SEPARATOR,
  formatDayShort,
  formatEuro,
  formatLiters,
  formatPricePerLiterSpoken,
  formatPricePerLiterText,
  joinDetails,
  toSpokenText,
} from "@/lib/format";
import { useIsLargeFont } from "@/lib/fontScale";
import { spacing, typeStyle, useAppTheme } from "@/lib/theme";

/** Design-system.md → EntryListItem: at least 72 dp high. */
const ROW_MIN_HEIGHT = 72;
/** Fixed width of the date column, so all stations start at the same x. */
const DATE_COLUMN_WIDTH = 44;
/** Day and total in the display font, bold like the mockup (the type tokens only define 600). */
const DAY_STYLE = { ...typeStyle("title-lg"), fontWeight: "700" } as const;
const TOTAL_STYLE = { ...typeStyle("title-md"), fontWeight: "700" } as const;
/** Rows stay calm: at most two badges. */
const MAX_BADGES = 2;

type Props = {
  refueling: Refueling;
  /** Result of the full-tank method for this refueling; undefined or "start" shows no badge. */
  consumption: RefuelingConsumption | undefined;
  /** Trend against the vehicle average and best value (#298); undefined with fewer than two intervals. */
  insight: ConsumptionInsight | undefined;
  /** Cheaper per liter than the average of its month (M13): shows the "Schnäppchen" badge. */
  isBargain: boolean;
  /** Place in its month, for the timeline line. */
  position: RailPosition;
  onPress: () => void;
};

/** One refueling on the history timeline: date, rail, station, total, liters · price and badges. */
export function RefuelingListItem({
  refueling,
  consumption,
  insight,
  isBargain,
  position,
  onPress,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const largeFont = useIsLargeFont();
  const date = formatDayShort(refueling.refueledOn);
  const liters = formatLiters(refueling.volumeMl);
  const total = formatEuro(refueling.totalCents);
  const bargain: Badge | null = isBargain
    ? { icon: "tag-outline", label: t("history.bargain"), tone: "success" }
    : null;
  // Priority = order: consumption > best value > bargain.
  const badges = [consumptionBadge(consumption, insight, t), bestBadge(insight, t), bargain]
    .filter((badge) => badge !== null)
    .slice(0, MAX_BADGES);

  // One label for the row, so TalkBack does not read its parts one by one.
  const spokenParts = [
    t("history.itemLabel", {
      station: refueling.stationName,
      date,
      liters,
      price: formatPricePerLiterSpoken(refueling.pricePerLiterTenthCents),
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
        {!largeFont && <DateColumn date={date} />}
        <TimelineRail position={position} />
        <View style={styles.body}>
          {largeFont && (
            <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
              {date}
            </Text>
          )}
          <View style={styles.top}>
            <Text variant="titleMedium" numberOfLines={2} style={styles.station}>
              {refueling.stationName}
            </Text>
            <Text style={TOTAL_STYLE}>{total}</Text>
          </View>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {liters}
            {DETAILS_SEPARATOR}
            <Text variant="labelLarge" style={{ color: colors.price }}>
              {formatPricePerLiterText(refueling.pricePerLiterTenthCents)}
            </Text>
          </Text>
          {badges.length > 0 && (
            <View style={styles.badges}>
              {badges.map((badge) => (
                <StatusBadge key={badge.label} {...badge} />
              ))}
            </View>
          )}
        </View>
      </View>
    </TouchableRipple>
  );
}

/** "18. Nov." → big "18" over small "Nov.": split from the central short date, no own formatter. */
function DateColumn({ date }: { date: string }) {
  const { colors } = useAppTheme();
  const [day = "", ...month] = date.split(" ");
  return (
    <View style={styles.dateColumn}>
      <Text style={DAY_STYLE}>{day.replace(/\.$/, "")}</Text>
      <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
        {month.join(" ")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // No vertical padding: the rail line runs through the full row height into the next row.
  row: {
    flexDirection: "row",
    minHeight: ROW_MIN_HEIGHT,
    paddingLeft: spacing("space-3"),
    paddingRight: spacing("space-4"),
  },
  dateColumn: { width: DATE_COLUMN_WIDTH, alignItems: "center", paddingTop: spacing("space-3") },
  body: {
    flex: 1,
    minWidth: 0,
    gap: spacing("space-1"),
    paddingVertical: spacing("space-3"),
  },
  top: { flexDirection: "row", justifyContent: "space-between", gap: spacing("space-2") },
  station: { flex: 1 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: spacing("space-1") },
});
