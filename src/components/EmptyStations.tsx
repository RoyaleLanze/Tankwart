import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

import { NoStations } from "@/components/NoStations";
import { StationsRefreshBanner } from "@/components/StationsRefreshBanner";
import { ThemedRefreshControl } from "@/components/ThemedRefreshControl";
import type { RadiusKm } from "@/features/stations/logic/sortStations";
import type { StationsView } from "@/features/stations/logic/stationsView";
import { formatTimeOfDay } from "@/lib/format";

type Props = {
  view: Extract<StationsView, { kind: "empty" }>;
  radiusKm: RadiusKm;
  approximate: boolean;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  /** Missing while the list is for a searched place. */
  onRelocate?: () => void;
  onRetry: () => void;
  /** Pull-to-refresh: the empty result may have changed, as in the list (M9). */
  onRefresh: () => void;
};

/**
 * No station in the radius; if the refresh failed, a banner stays on top (M15). Below it one
 * scroll area (pull to refresh like the list), so at a large font the buttons stay reachable
 * (same pattern as StationsFiltersFrame, not shared: there the chips scroll with the message).
 */
export function EmptyStations({ view, onRetry, onRefresh, ...noStations }: Props) {
  const { t } = useTranslation();
  const time = formatTimeOfDay(view.fetchedAt);
  return (
    <View style={styles.screen}>
      {view.refreshFailed && (
        <StationsRefreshBanner
          code={view.failureCode}
          message={t("stations.refreshFailedEmpty", { time })}
          time={time}
          onRetry={onRetry}
          retrying={view.refreshing}
        />
      )}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<ThemedRefreshControl refreshing={view.refreshing} onRefresh={onRefresh} />}
      >
        {/* A row, so the screen's flex: 1 fills the width and stretches over the height of its
            content. In a column it would collapse in the scroll area and not centre the message. */}
        <View style={styles.body}>
          <NoStations {...noStations} onReload={onRefresh} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1 },
  body: { flexGrow: 1, flexDirection: "row" },
});
