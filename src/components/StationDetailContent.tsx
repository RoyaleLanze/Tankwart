import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import { OpenBadge } from "@/components/OpenBadge";
import { StationOpeningHours } from "@/components/StationOpeningHours";
import { StationPrices } from "@/components/StationPrices";
import { formatStationAddress } from "@/features/stations/logic/stationAddress";
import { PRICE_SOURCE_TEXT } from "@/features/stations/messages";
import type { StationDetail } from "@/features/stations/types";
import { formatFetchedAt, joinDetails } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  station: StationDetail;
};

/** All facts of one station (M11) in sections: who and where, prices, opening times, source. */
export function StationDetailContent({ station }: Props) {
  const { colors } = useAppTheme();
  const subtitle = joinDetails([station.brand, formatStationAddress(station)]);
  const noteStyle = [styles.note, { color: colors.onSurfaceVariant }];

  return (
    <SafeAreaView edges={["bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text variant="titleLarge" accessibilityRole="header">
            {station.name}
          </Text>
          {subtitle ? (
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              {subtitle}
            </Text>
          ) : null}
          <OpenBadge isOpen={station.isOpen} />
        </View>
        <StationPrices prices={station.pricesTenthCents} />
        <StationOpeningHours openingTimes={station.openingTimes} wholeDay={station.wholeDay} />
        <View>
          <Text variant="bodySmall" style={noteStyle}>
            {formatFetchedAt(station.fetchedAt)}
          </Text>
          <Text variant="bodySmall" style={noteStyle}>
            {PRICE_SOURCE_TEXT}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing("space-4"), gap: spacing("space-6") },
  header: { gap: spacing("space-2"), alignItems: "flex-start" },
  note: { paddingTop: spacing("space-1") },
});
