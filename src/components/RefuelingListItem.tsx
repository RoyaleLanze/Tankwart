import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { TouchableRipple } from "react-native-paper";

import { type Badge, rowBadges, trendLabel } from "@/components/insightBadges";
import { RefuelingRowBody } from "@/components/RefuelingRowBody";
import { TimelineDate } from "@/components/TimelineDate";
import { ROW_PADDING_LEFT, TimelineRail } from "@/components/TimelineRail";
import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import type { Refueling } from "@/features/refuelings/types";
import {
  formatDayShort,
  formatEuro,
  formatLiters,
  formatPricePerLiterSpoken,
  joinDetails,
  toSpokenText,
} from "@/lib/format";
import { useIsLargeFont } from "@/lib/fontScale";
import { spacing } from "@/lib/theme";

/** Design-system.md → EntryListItem: at least 72 dp high. */
const ROW_MIN_HEIGHT = 72;
type Props = {
  refueling: Refueling;
  /** Result of the full-tank method for this refueling; undefined or "start" shows no badge. */
  consumption: RefuelingConsumption | undefined;
  /** Trend against the vehicle average and best value (#298); undefined with fewer than two intervals. */
  insight: ConsumptionInsight | undefined;
  /** Cheaper per liter than the average of its month (M13): shows the "Schnäppchen" badge. */
  isBargain: boolean;
  /** Place in its month, for the timeline line. */
  /** Last row of the whole list: its line ends at the dot. */
  isLast: boolean;
  onPress: () => void;
};

/** One refueling on the history timeline: date, rail, station, total, liters · price and badges. */
export function RefuelingListItem({
  refueling,
  consumption,
  insight,
  isBargain,
  isLast,
  onPress,
}: Props) {
  const { t } = useTranslation();
  const largeFont = useIsLargeFont();
  const date = formatDayShort(refueling.refueledOn);
  const badges = rowBadges(consumption, insight, isBargain, t);
  const label = spokenLabel(refueling, date, badges, insight, t);

  return (
    <TouchableRipple
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t("history.itemHint")}
    >
      <View style={styles.row}>
        {!largeFont && <TimelineDate isoDate={refueling.refueledOn} />}
        <TimelineRail isLast={isLast} />
        <RefuelingRowBody refueling={refueling} date={date} badges={badges} showDate={largeFont} />
      </View>
    </TouchableRipple>
  );
}

/** One label for the row, so TalkBack does not read its parts one by one. */
function spokenLabel(
  refueling: Refueling,
  date: string,
  badges: Badge[],
  insight: ConsumptionInsight | undefined,
  t: TFunction,
): string {
  const spokenParts = [
    t("history.itemLabel", {
      station: refueling.stationName,
      date,
      liters: formatLiters(refueling.volumeMl),
      price: formatPricePerLiterSpoken(refueling.pricePerLiterTenthCents),
      total: formatEuro(refueling.totalCents),
    }),
    ...badges.map((badge) => badge.label),
    // The visible trend is only an arrow on the value badge; TalkBack reads it as text.
    insight ? trendLabel(insight.trend, t) : null,
  ];
  return toSpokenText(joinDetails(spokenParts));
}

const styles = StyleSheet.create({
  // No vertical padding: the rail line runs through the full row height into the next row.
  row: {
    flexDirection: "row",
    minHeight: ROW_MIN_HEIGHT,
    paddingLeft: ROW_PADDING_LEFT,
    paddingRight: spacing("space-4"),
  },
});
