import { useRouter } from "expo-router";
import { type ReactNode, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { StationsRefreshBanner } from "@/components/StationsRefreshBanner";
import { StationCard } from "@/components/StationCard";
import { StationsListHeader } from "@/components/StationsListHeader";
import { ThemedRefreshControl } from "@/components/ThemedRefreshControl";
import { priceGaps } from "@/features/stations/logic/priceGap";
import type { StationsErrorCode } from "@/features/stations/logic/pricesErrors";
import { PLACE_SOURCE_TEXT, PRICE_SOURCE_TEXT } from "@/features/stations/messages";
import type { StationHighlight } from "@/features/stations/logic/stationHighlight";
import type { Station, StationsSelection } from "@/features/stations/types";
import { formatTimeOfDay } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  stations: readonly Station[];
  selection: StationsSelection;
  fetchedAt: Date;
  /** The cheapest open station and its savings (M10); null if no open station has a price. */
  highlight: StationHighlight | null;
  /** The position is only approximate: shows a hint above the list. */
  approximate: boolean;
  /** The list is for a searched place: its source is named next to the price source. */
  showPlaceCredit: boolean;
  /** The chips shown in the header; the caller owns them, the list only places them. */
  filters: ReactNode;
  /** A refresh (pull or retry) is running. */
  refreshing: boolean;
  /** The last refresh failed: the list is the old one, a banner says so. */
  refreshFailed: boolean;
  /** Replaces the text of the banner, e.g. when the list is the one stored on the device. */
  refreshFailedMessage?: string;
  /** Why the refresh failed, if known: "unauthorized" offers signing out in the banner. */
  failureCode?: StationsErrorCode;
  onRefresh: () => void;
  onRetry: () => void;
};

/**
 * The sorted stations with chips, fetch time and a hint in the header and the source in the
 * footer (M9). Pull to refresh; a failed refresh shows a banner above the old list (M15).
 */
export function StationsList({
  stations,
  selection,
  fetchedAt,
  highlight,
  approximate,
  showPlaceCredit,
  filters,
  refreshing,
  refreshFailed,
  refreshFailedMessage,
  failureCode,
  onRefresh,
  onRetry,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const router = useRouter();
  const time = formatTimeOfDay(fetchedAt);
  const gaps = useMemo(
    () => priceGaps(stations, selection.fuelType),
    [stations, selection.fuelType],
  );

  return (
    <View style={styles.screen}>
      {refreshFailed && (
        <StationsRefreshBanner
          code={failureCode}
          message={refreshFailedMessage ?? t("stations.refreshFailed", { time })}
          time={time}
          onRetry={onRetry}
          retrying={refreshing}
        />
      )}
      <FlatList
        data={stations}
        keyExtractor={(station) => station.id}
        renderItem={({ item }) => (
          <StationCard
            station={item}
            fuelType={selection.fuelType}
            cheapest={highlight?.cheapestId === item.id ? highlight : undefined}
            priceGap={gaps.get(item.id)}
            // navigate, not push: a second tap while the detail opens must not stack another one.
            onPress={() =>
              router.navigate({
                pathname: "/stations/[id]",
                // The detail shows the cost of a refill there: it needs what the list knows.
                params: {
                  id: item.id,
                  distance: String(item.distanceMeters),
                  fuel: selection.fuelType,
                },
              })
            }
          />
        )}
        refreshControl={<ThemedRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <StationsListHeader
            selection={selection}
            fetchedAt={fetchedAt}
            approximate={approximate}
            refreshing={refreshing}
            onRefresh={onRefresh}
          >
            {filters}
          </StationsListHeader>
        }
        ListFooterComponent={
          <Text variant="bodySmall" style={[styles.footer, { color: colors.onSurfaceVariant }]}>
            {showPlaceCredit ? `${PRICE_SOURCE_TEXT}\n${PLACE_SOURCE_TEXT}` : PRICE_SOURCE_TEXT}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { gap: spacing("space-3"), padding: spacing("space-4") },
  footer: { paddingTop: spacing("space-2") },
});
