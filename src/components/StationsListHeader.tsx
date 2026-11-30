import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { ApproximateLocationHint } from "@/components/ApproximateLocationHint";
import type { StationsSelection } from "@/features/stations/types";
import { formatFetchedAt } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  selection: StationsSelection;
  /** When the prices were fetched: up here, so it is visible without scrolling a long list. */
  fetchedAt: Date;
  /** The position is only approximate: shows a hint below the chips. */
  approximate: boolean;
  /** The chips, between summary and hint. */
  children: ReactNode;
};

/** Top of the stations list: how it is sorted, when it was fetched, the chips and the approximate-position hint. */
export function StationsListHeader({ selection, fetchedAt, approximate, children }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  return (
    <View style={styles.header}>
      <View>
        <Text variant="titleMedium" accessibilityRole="header" accessibilityLiveRegion="polite">
          {t(`stations.orderSummary.${selection.sortOrder}`)}
        </Text>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {formatFetchedAt(fetchedAt)}
        </Text>
      </View>
      {children}
      {approximate && <ApproximateLocationHint />}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing("space-3") },
});
