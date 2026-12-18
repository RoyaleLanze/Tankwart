import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import type { MonthStats } from "@/features/stats/logic/period";
import { HOME_KPI_STACK_SCALE, useIsFontScaleFrom } from "@/lib/fontScale";
import {
  formatEuro,
  formatEuroSpoken,
  formatLiters,
  formatLitersSpoken,
  formatMonthKey,
} from "@/lib/format";
import { radius, spacing, useAppTheme } from "@/lib/theme";

import { HomeComparisonBars } from "./HomeComparisonBars";

type Props = {
  current: MonthStats;
  previous: MonthStats;
  /** current − previous in cents. */
  costDifferenceCents: number;
};

const ARROW_SIZE = 20;

/** The arrow is no color-only hint: the text says more or less as well; `spokenText` reads "Euro". */
function describeDifference(t: TFunction, costDifferenceCents: number, hasPreviousMonth: boolean) {
  const plain = (key: "home.noPreviousMonth" | "home.sameAsPreviousMonth") => {
    const text = t(key);
    return { icon: null, text, spokenText: text };
  };
  if (!hasPreviousMonth) return plain("home.noPreviousMonth");
  if (costDifferenceCents === 0) return plain("home.sameAsPreviousMonth");
  const cents = Math.abs(costDifferenceCents);
  const key = costDifferenceCents > 0 ? "home.moreThanPreviousMonth" : "home.lessThanPreviousMonth";
  return {
    icon: costDifferenceCents > 0 ? "arrow-up" : "arrow-down",
    text: t(key, { amount: formatEuro(cents) }),
    spokenText: t(key, { amount: formatEuroSpoken(cents) }),
  };
}

/** Hero card of the home screen: this month's spending large, with count, liters and the previous month (M8). */
export function HomeSummaryCard({ current, previous, costDifferenceCents }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  // At a large system font the count and liters move below the amount instead of squeezing it.
  const stacked = useIsFontScaleFrom(HOME_KPI_STACK_SCALE);
  const color = { color: colors.onPrimaryContainer };
  // No refueling last month: the difference would only repeat the total, and a bar would be empty.
  const hasPreviousMonth = previous.refuelingCount > 0;
  const difference = describeDifference(t, costDifferenceCents, hasPreviousMonth);
  const spending = t("home.spending", { month: formatMonthKey(current.month) });
  const count = t("home.refuelingCount", { count: current.refuelingCount });
  const spoken = [
    `${spending}: ${formatEuroSpoken(current.totalCents)}`,
    `${count}, ${formatLitersSpoken(current.volumeMl)}`,
    hasPreviousMonth &&
      t("home.previousMonthSpoken", {
        month: formatMonthKey(previous.month),
        amount: formatEuroSpoken(previous.totalCents),
      }),
    difference.spokenText,
  ];

  return (
    // One TalkBack node: the card is read as a whole instead of line by line.
    <View
      style={[styles.card, { backgroundColor: colors.primaryContainer }]}
      accessible
      accessibilityLabel={spoken.filter(Boolean).join(". ")}
    >
      <Text variant="labelLarge" style={color}>
        {spending}
      </Text>
      <View style={stacked ? styles.amountStacked : styles.amountRow}>
        <Text variant="displayMedium" style={[styles.total, color]}>
          {formatEuro(current.totalCents)}
        </Text>
        <View style={stacked ? undefined : styles.counts}>
          <Text variant="bodyMedium" style={color}>
            {count}
          </Text>
          <Text variant="bodyMedium" style={color}>
            {formatLiters(current.volumeMl)}
          </Text>
        </View>
      </View>
      {hasPreviousMonth && <HomeComparisonBars current={current} previous={previous} />}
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
  amountRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  amountStacked: { gap: spacing("space-1") },
  counts: { alignItems: "flex-end", paddingBottom: spacing("space-2") },
  total: { fontVariant: ["tabular-nums"] },
  difference: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing("space-1"),
    marginTop: spacing("space-2"),
  },
});
