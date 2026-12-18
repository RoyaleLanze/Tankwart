import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import type { ListedRefueling } from "@/features/refuelings/types";
import type { StatsEntry } from "@/features/stats/logic/period";
import { spacing } from "@/lib/theme";

import { RefuelingListItem } from "./RefuelingListItem";
import { WrappingButton } from "./WrappingButton";

type Props = {
  /** The newest refuelings, newest first. */
  entries: readonly StatsEntry<ListedRefueling>[];
  insights: ReadonlyMap<string, ConsumptionInsight> | undefined;
  bargains: ReadonlySet<string> | undefined;
  onOpenRefueling: (id: string) => void;
  onOpenHistory: () => void;
};

/** "Zuletzt getankt" on the home screen: the newest refuelings as timeline rows and a link to the history. */
export function HomeRecentRefuelings({
  entries,
  insights,
  bargains,
  onOpenRefueling,
  onOpenHistory,
}: Props) {
  const { t } = useTranslation();

  return (
    <View>
      <View style={styles.header}>
        <Text variant="titleMedium" accessibilityRole="header" style={styles.title}>
          {t("home.recent")}
        </Text>
        <WrappingButton
          mode="text"
          label={t("home.recentHistory")}
          accessibilityLabel={t("home.recentHistoryLabel")}
          onPress={onOpenHistory}
        />
      </View>
      {entries.map(({ refueling, consumption }, index) => (
        <RefuelingListItem
          key={refueling.id}
          refueling={refueling}
          consumption={consumption}
          insight={insights?.get(refueling.id)}
          isBargain={bargains?.has(refueling.id) ?? false}
          isFirst={index === 0}
          isLast={index === entries.length - 1}
          onPress={() => onOpenRefueling(refueling.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // The text button has its own inner padding, so it sits closer to the edge than the 16 dp grid.
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing("space-2"),
    paddingLeft: spacing("space-4"),
    paddingRight: spacing("space-2"),
  },
  title: { flex: 1 },
});
