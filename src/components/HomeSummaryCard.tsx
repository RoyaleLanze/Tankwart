import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import type { MonthStats } from "@/features/stats/logic/period";
import { formatEuro, formatLiters, formatMonth } from "@/lib/format";
import { radius, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  current: MonthStats;
  /** current − previous in cents. */
  costDifferenceCents: number;
  /** False without a refueling last month: then the difference would only repeat the total. */
  hasPreviousMonth: boolean;
};

const ARROW_SIZE = 20;

/** The arrow is no color-only hint: the text says more or less as well. */
function describeDifference(t: TFunction, costDifferenceCents: number, hasPreviousMonth: boolean) {
  if (!hasPreviousMonth) return { icon: null, text: t("home.noPreviousMonth") };
  if (costDifferenceCents === 0) return { icon: null, text: t("home.sameAsPreviousMonth") };
  const amount = formatEuro(Math.abs(costDifferenceCents));
  return costDifferenceCents > 0
    ? { icon: "arrow-up", text: t("home.moreThanPreviousMonth", { amount }) }
    : { icon: "arrow-down", text: t("home.lessThanPreviousMonth", { amount }) };
}

/** Hero card of the home screen: this month's spending large, with count, liters and the previous month (M8). */
export function HomeSummaryCard({ current, costDifferenceCents, hasPreviousMonth }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const color = { color: colors.onPrimaryContainer };
  const difference = describeDifference(t, costDifferenceCents, hasPreviousMonth);

  return (
    // One TalkBack node: the card is read as a whole instead of line by line.
    <View style={[styles.card, { backgroundColor: colors.primaryContainer }]} accessible>
      <Text variant="labelLarge" style={color}>
        {t("home.spending", { month: formatMonth(`${current.month}-01`) })}
      </Text>
      <Text variant="displayMedium" style={[styles.total, color]}>
        {formatEuro(current.totalCents)}
      </Text>
      <Text variant="bodyMedium" style={color}>
        {t("home.summary", {
          count: current.refuelingCount,
          liters: formatLiters(current.volumeMl),
        })}
      </Text>
      <View style={styles.difference}>
        {difference.icon && (
          <Icon source={difference.icon} size={ARROW_SIZE} color={colors.onPrimaryContainer} />
        )}
        <Text variant="bodyMedium" style={color}>
          {difference.text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing("space-1"),
    padding: spacing("space-4"),
    borderRadius: radius("radius-xl"),
  },
  total: { fontVariant: ["tabular-nums"] },
  difference: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-1"),
    marginTop: spacing("space-2"),
  },
});
