import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import { savingsView } from "@/features/stats/logic/savingsView";
import { formatEuro, formatEuroSpoken } from "@/lib/format";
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
  const view = savingsView(savingsCents);
  // The label replaces the children for TalkBack, so the amount is read as "Euro" instead of "€".
  const spokenLabel = [
    t(view.titleKey),
    view.amountCents !== null && formatEuroSpoken(view.amountCents),
    t(view.textKey, months),
  ]
    .filter(Boolean)
    .join(". ");

  return (
    <View
      style={[styles.card, { backgroundColor: colors.primaryContainer }]}
      accessible
      accessibilityLabel={spokenLabel}
    >
      <Text variant="labelLarge" style={color}>
        {t(view.titleKey)}
      </Text>
      {view.amountCents !== null && (
        <Text variant="displaySmall" style={[styles.amount, color]}>
          {formatEuro(view.amountCents)}
        </Text>
      )}
      <View style={styles.explanation}>
        {view.icon && (
          <Icon source={view.icon} size={ARROW_SIZE} color={colors.onPrimaryContainer} />
        )}
        <Text variant="bodyMedium" style={[styles.text, color]}>
          {t(view.textKey, months)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing("space-1"), padding: spacing("space-4"), borderRadius: radius("radius-xl") },
  amount: { fontVariant: ["tabular-nums"] },
  explanation: { flexDirection: "row", alignItems: "center", gap: spacing("space-1") },
  text: { flex: 1 },
});
