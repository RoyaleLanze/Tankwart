import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { IconButton, Text } from "react-native-paper";

import { ApproximateLocationHint } from "@/components/ApproximateLocationHint";
import type { StationsSelection } from "@/features/stations/types";
import { formatFetchedAt } from "@/lib/format";
import { radius, sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  selection: StationsSelection;
  /** When the prices were fetched: up here, so it is visible without scrolling a long list. */
  fetchedAt: Date;
  /** The position is only approximate: shows a hint below the chips. */
  approximate: boolean;
  /** A refresh is running: the refresh button is locked, a second request would cost another price query. */
  refreshing: boolean;
  /** Asks the prices anew; the visible alternative to pull-to-refresh. */
  onRefresh: () => void;
  /** The chips, between summary and hint. */
  children: ReactNode;
};

/** Top of the stations list: how it is sorted, when it was fetched, the chips and the approximate-position hint. */
export function StationsListHeader({
  selection,
  fetchedAt,
  approximate,
  refreshing,
  onRefresh,
  children,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  return (
    <View style={styles.header}>
      <View>
        <Text variant="titleMedium" accessibilityRole="header" accessibilityLiveRegion="polite">
          {t(`stations.orderSummary.${summaryOrder(selection)}`)}
        </Text>
        <View style={styles.fetched}>
          <Text
            variant="bodySmall"
            accessibilityLiveRegion="polite"
            style={[styles.fetchedText, { color: colors.onSurfaceVariant }]}
          >
            {formatFetchedAt(fetchedAt)}
          </Text>
          <IconButton
            icon="refresh"
            onPress={onRefresh}
            disabled={refreshing}
            accessibilityLabel={t("stations.refresh")}
            style={styles.refresh}
          />
        </View>
      </View>
      {children}
      {approximate && <ApproximateLocationHint />}
    </View>
  );
}

/** Without the detour the order "savings" is the price order, so the header says that. */
function summaryOrder({ sortOrder, detourIncluded }: StationsSelection) {
  return sortOrder === "savings" && !detourIncluded ? "price" : sortOrder;
}

const styles = StyleSheet.create({
  header: { gap: spacing("space-3") },
  fetched: { flexDirection: "row", alignItems: "center" },
  fetchedText: { flex: 1 },
  // Paper's icon button is 40 dp and its hitSlop does not work on Android: the button gets
  // touch-min itself; Paper's default margin is dropped so the button sits at the row's end.
  refresh: {
    margin: 0,
    width: sizes("touch-min"),
    height: sizes("touch-min"),
    borderRadius: radius("radius-full"),
  },
});
