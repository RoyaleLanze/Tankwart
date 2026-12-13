import { useRouter } from "expo-router";
import { useMemo } from "react";
import { SectionList, StyleSheet } from "react-native";

import { HistoryMonthHeader } from "@/components/HistoryMonthHeader";
import { RefuelingListItem } from "@/components/RefuelingListItem";
import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import { type HistorySection, isLastEntry } from "@/features/refuelings/logic/history";
import type { ListedRefueling } from "@/features/refuelings/types";
import { LIST_BOTTOM_PADDING, useAppTheme } from "@/lib/theme";

type Props = {
  sections: HistorySection<ListedRefueling>[];
  bargains: ReadonlySet<string> | undefined;
  insights: ReadonlyMap<string, ConsumptionInsight> | undefined;
};

/** The months and refuelings of the history as a timeline list. */
export function HistoryList({ sections, bargains, insights }: Props) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const listStyle = useMemo(() => ({ backgroundColor: colors.surface }), [colors.surface]);
  return (
    <SectionList
      sections={sections}
      keyExtractor={(entry) => entry.refueling.id}
      renderSectionHeader={({ section }) => (
        <HistoryMonthHeader
          month={section.month}
          refuelingCount={section.stats.refuelingCount}
          volumeMl={section.stats.volumeMl}
          totalCents={section.stats.totalCents}
          isFirst={section === sections[0]}
        />
      )}
      renderItem={({ item, index, section }) => (
        <RefuelingListItem
          refueling={item.refueling}
          consumption={item.consumption}
          insight={insights?.get(item.refueling.id)}
          isBargain={bargains?.has(item.refueling.id) ?? false}
          isLast={isLastEntry(sections, section, index)}
          onPress={() => router.navigate(`/refuelings/${item.refueling.id}`)}
        />
      )}
      // The month chips scroll with the rows: the rail runs through them.
      stickySectionHeadersEnabled={false}
      // Timeline sits on surface like the month headers, as in the mockup.
      style={listStyle}
      contentContainerStyle={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: LIST_BOTTOM_PADDING },
});
