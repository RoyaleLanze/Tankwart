import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { TouchableRipple } from "react-native-paper";

import { RefuelingRowBody } from "@/components/RefuelingRowBody";
import { type RowDetails, rowDetails } from "@/components/rowDetails";
import { TimelineDate } from "@/components/TimelineDate";
import { ROW_PADDING_LEFT, TimelineRail } from "@/components/TimelineRail";
import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import type { ListedRefueling } from "@/features/refuelings/types";
import {
  formatDateSpoken,
  formatDayShort,
  formatEuroSpoken,
  formatLitersSpoken,
  formatPricePerLiterSpoken,
  joinSpoken,
  toSpokenText,
} from "@/lib/format";
import { useIsLargeFont } from "@/lib/fontScale";
import { spacing } from "@/lib/theme";

import { syncStateLabel } from "@/components/SyncStateBadge";

/** Design-system.md → EntryListItem: at least 72 dp high. */
const ROW_MIN_HEIGHT = 72;
type Props = {
  refueling: ListedRefueling;
  /** Result of the full-tank method for this refueling; undefined or "start" shows no badge. */
  consumption: RefuelingConsumption | undefined;
  /** Trend against the vehicle average and best value (#298); undefined with fewer than two intervals. */
  insight: ConsumptionInsight | undefined;
  /** Cheaper per liter than the average of its month (M13): shows the "Schnäppchen" badge. */
  isBargain: boolean;
  /** First row without a month chip above it (home): its line starts at the dot. */
  isFirst?: boolean;
  /** Last row of the whole list: its line ends at the dot. */
  isLast: boolean;
  onPress: () => void;
};

/** One refueling on the history timeline: date, rail, station, total, liters · price and consumption. */
export function RefuelingListItem({
  refueling,
  consumption,
  insight,
  isBargain,
  isFirst = false,
  isLast,
  onPress,
}: Props) {
  const { t } = useTranslation();
  const largeFont = useIsLargeFont();
  const date = formatDayShort(refueling.refueledOn);
  const details = rowDetails(consumption, insight, isBargain, t);
  const label = spokenLabel(refueling, details, t);

  return (
    <TouchableRipple
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t("history.itemHint")}
    >
      <View style={styles.row}>
        {!largeFont && <TimelineDate isoDate={refueling.refueledOn} />}
        <TimelineRail isFirst={isFirst} isLast={isLast} />
        <RefuelingRowBody
          refueling={refueling}
          date={date}
          details={details}
          showDate={largeFont}
        />
      </View>
    </TouchableRipple>
  );
}

/**
 * One label for the row, so TalkBack does not read its parts one by one: units and the date in
 * words, and a sync state first, so it does not trail behind as a fragment.
 */
function spokenLabel(refueling: ListedRefueling, details: RowDetails, t: TFunction): string {
  const main = joinSpoken([
    t("history.itemLabel", {
      station: details.isBargain
        ? `${refueling.stationName}, ${t("history.bargainSpoken")}`
        : refueling.stationName,
      date: formatDateSpoken(refueling.refueledOn),
      liters: formatLitersSpoken(refueling.volumeMl),
      price: formatPricePerLiterSpoken(refueling.pricePerLiterTenthCents),
      total: formatEuroSpoken(refueling.totalCents),
    }),
    ...details.spoken,
  ]);
  const label = refueling.syncState
    ? t("history.itemLabelSync", { state: syncStateLabel(refueling.syncState), label: main })
    : main;
  return toSpokenText(label);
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
