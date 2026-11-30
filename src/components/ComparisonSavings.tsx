import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import { formatEuro } from "@/lib/format";
import { radius, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  /** (Ø price base − Ø price current) × liters; positive means cheaper. Null if a month has no refueling. */
  savingsCents: number | null;
  /** Both months, already formatted. */
  baseMonth: string;
  currentMonth: string;
};

const ARROW_SIZE = 20;

/** Savings of the comparison (M13) on primary-container: arrow and text say more or less, not the color. */
export function ComparisonSavings({ savingsCents, baseMonth, currentMonth }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const color = { color: colors.onPrimaryContainer };
  const months = { base: baseMonth, current: currentMonth };
  const icon = savingsCents === null || savingsCents === 0 ? null : savingsDirection(savingsCents);

  return (
    <View style={[styles.card, { backgroundColor: colors.primaryContainer }]} accessible>
      <Text variant="labelLarge" style={color}>
        {t(titleKey(savingsCents))}
      </Text>
      {savingsCents !== null && (
        <Text variant="displaySmall" style={[styles.amount, color]}>
          {formatEuro(Math.abs(savingsCents))}
        </Text>
      )}
      <View style={styles.explanation}>
        {icon && <Icon source={icon} size={ARROW_SIZE} color={colors.onPrimaryContainer} />}
        <Text variant="bodyMedium" style={[styles.text, color]}>
          {savingsCents === null
            ? t("comparison.savingsUnknown")
            : t(savingsKey(savingsCents), months)}
        </Text>
      </View>
    </View>
  );
}

const titleKey = (cents: number | null) =>
  cents !== null && cents < 0 ? "comparison.extraCost" : "comparison.savings";

const savingsDirection = (cents: number) => (cents > 0 ? "arrow-down" : "arrow-up");

function savingsKey(cents: number) {
  if (cents === 0) return "comparison.savingsSame";
  return cents > 0 ? "comparison.savingsGained" : "comparison.savingsLost";
}

const styles = StyleSheet.create({
  card: { gap: spacing("space-1"), padding: spacing("space-4"), borderRadius: radius("radius-xl") },
  amount: { fontVariant: ["tabular-nums"] },
  explanation: { flexDirection: "row", alignItems: "center", gap: spacing("space-1") },
  text: { flex: 1 },
});
