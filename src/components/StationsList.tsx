import type { ReactNode } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { StationCard } from "@/components/StationCard";
import { StationsListHeader } from "@/components/StationsListHeader";
import { PRICE_SOURCE_TEXT } from "@/features/stations/messages";
import type { Station, StationsSelection } from "@/features/stations/types";
import { formatFetchedAt } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  stations: readonly Station[];
  selection: StationsSelection;
  fetchedAt: Date;
  /** The position is only approximate: shows a hint above the list. */
  approximate: boolean;
  /** The chips shown in the header; the caller owns them, the list only places them. */
  filters: ReactNode;
};

/** The sorted stations with what the list shows (fuel, radius, order), chips, a hint, fetch time and source (M9). */
export function StationsList({ stations, selection, fetchedAt, approximate, filters }: Props) {
  const { colors } = useAppTheme();
  const subtle = { color: colors.onSurfaceVariant };

  return (
    <FlatList
      data={stations}
      keyExtractor={(station) => station.id}
      renderItem={({ item }) => <StationCard station={item} fuelType={selection.fuelType} />}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        <StationsListHeader selection={selection} approximate={approximate}>
          {filters}
        </StationsListHeader>
      }
      ListFooterComponent={
        <View style={styles.footer}>
          <Text variant="bodySmall" style={subtle}>
            {formatFetchedAt(fetchedAt)}
          </Text>
          <Text variant="bodySmall" style={subtle}>
            {PRICE_SOURCE_TEXT}
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing("space-3"), padding: spacing("space-4") },
  footer: { gap: spacing("space-1"), paddingTop: spacing("space-2") },
});
