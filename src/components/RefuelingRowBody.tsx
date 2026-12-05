import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import type { Badge } from "@/components/insightBadges";
import { StatusBadge } from "@/components/StatusBadge";
import { ROW_VERTICAL_PADDING } from "@/components/TimelineRail";
import type { Refueling } from "@/features/refuelings/types";
import { DETAILS_SEPARATOR, formatEuro, formatLiters, formatPricePerLiterText } from "@/lib/format";
import { spacing, typeStyle, useAppTheme } from "@/lib/theme";

/** Display font, bold like the mockup (the type tokens only define 600). */
const TOTAL_STYLE = { ...typeStyle("title-md"), fontWeight: "700" } as const;

type Props = {
  refueling: Refueling;
  /** Short date, shown as the first line when the date column is gone (large font). */
  date: string;
  badges: Badge[];
  showDate: boolean;
};

/** Right of the rail: station and total, "34,4 L · 1,689 €/L" and the badges. */
export function RefuelingRowBody({ refueling, date, badges, showDate }: Props) {
  const { colors } = useAppTheme();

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
        </Text>
        <Text style={TOTAL_STYLE}>{formatEuro(refueling.totalCents)}</Text>
      </View>
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
        {formatLiters(refueling.volumeMl)}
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
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, minWidth: 0, gap: spacing("space-1"), paddingVertical: ROW_VERTICAL_PADDING },
  top: { flexDirection: "row", justifyContent: "space-between", gap: spacing("space-2") },
  station: { flex: 1 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: spacing("space-1") },
});
