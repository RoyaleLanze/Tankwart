import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import type { ConsumptionDetail, RowDetails } from "@/components/rowDetails";
import type { Refueling } from "@/features/refuelings/types";
import { DETAILS_DOT, formatLiters, formatPricePerLiterText } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

const DETAIL_ICON_SIZE = 16;

type Props = { refueling: Refueling; details: RowDetails };

/**
 * Second line of a history row: "36,4 L · 1,688 €/L · ↓ 6,1 L/100 km". Partial fill (½) and
 * bargain (tag) are small icons behind liters and price. The icons are decorative, the row's
 * spoken label says the same. At large fonts the parts wrap, each keeping the dot behind it.
 */
export function RefuelingDetailsLine({ refueling, details }: Props) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.line}>
      <Part>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {formatLiters(refueling.volumeMl)}
        </Text>
        {details.isPartial && (
          <Icon source="circle-half-full" size={DETAIL_ICON_SIZE} color={colors.warning} />
        )}
        <Dot />
      </Part>
      <Part>
        <Text variant="labelLarge" style={{ color: colors.price }}>
          {formatPricePerLiterText(refueling.pricePerLiterTenthCents)}
        </Text>
        {details.isBargain && (
          <Icon source="tag-outline" size={DETAIL_ICON_SIZE} color={colors.success} />
        )}
        {details.consumption && <Dot />}
      </Part>
      {details.consumption && (
        <Part>
          <ConsumptionPart detail={details.consumption} />
        </Part>
      )}
    </View>
  );
}

function ConsumptionPart({ detail }: { detail: ConsumptionDetail }) {
  const { colors } = useAppTheme();
  const trendColor = {
    success: colors.success,
    warning: colors.warning,
    accent: colors.onSurfaceVariant,
    neutral: colors.onSurfaceVariant,
  }[detail.tone];

  return (
    <>
      <Icon source={detail.icon} size={DETAIL_ICON_SIZE} color={trendColor} />
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
        {detail.text}
      </Text>
      {detail.isBest && (
        <Icon source="trophy-outline" size={DETAIL_ICON_SIZE} color={colors.onSurfaceVariant} />
      )}
    </>
  );
}

/** Keeps the dot together with the text before it when the line wraps. */
function Part({ children }: { children: ReactNode }) {
  return <View style={styles.part}>{children}</View>;
}

function Dot() {
  const { colors } = useAppTheme();
  return (
    <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
      {DETAILS_DOT}
    </Text>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: spacing("space-1"),
  },
  part: { flexDirection: "row", alignItems: "center", columnGap: spacing("space-1") },
});
