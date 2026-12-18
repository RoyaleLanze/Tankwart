import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { useTranslation } from "react-i18next";

import { RefuelingDetailsLine } from "@/components/RefuelingDetailsLine";
import type { RowDetails } from "@/components/rowDetails";
import { SyncStateBadge } from "@/components/SyncStateBadge";
import { ROW_VERTICAL_PADDING } from "@/components/TimelineRail";
import type { ListedRefueling } from "@/features/refuelings/types";
import { SUFFIX_SEPARATOR, formatEuro } from "@/lib/format";
import { spacing, typeStyle, useAppTheme } from "@/lib/theme";

const TOTAL_STYLE = typeStyle("value-md");

type Props = {
  /** A queued one (recorded offline) gets a badge below the details. */
  refueling: ListedRefueling;
  /** Short date, shown as the first line when the date column is gone (large font). */
  date: string;
  details: RowDetails;
  showDate: boolean;
};

/** Right of the rail: station (with the small "Schnäppchen" word) and total, then "34,4 L · 1,689 €/L · ↓ 6,1 L/100 km". */
export function RefuelingRowBody({ refueling, date, details, showDate }: Props) {
  const { colors } = useAppTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.body}>
      {showDate && (
        <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
          {date}
        </Text>
      )}
      <View style={styles.top}>
        <Text variant="titleMedium" numberOfLines={2} style={styles.station}>
          {refueling.stationName}
          {details.isBargain && (
            <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
              {`${SUFFIX_SEPARATOR}${t("history.bargain")}`}
            </Text>
          )}
        </Text>
        <Text style={TOTAL_STYLE}>{formatEuro(refueling.totalCents)}</Text>
      </View>
      <RefuelingDetailsLine refueling={refueling} details={details} />
      {refueling.syncState && <SyncStateBadge syncState={refueling.syncState} />}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, minWidth: 0, gap: spacing("space-1"), paddingVertical: ROW_VERTICAL_PADDING },
  top: { flexDirection: "row", justifyContent: "space-between", gap: spacing("space-2") },
  station: { flex: 1 },
});
