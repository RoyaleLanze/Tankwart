import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

import { NoStations } from "@/components/NoStations";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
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
};

/**
 * No station in the radius; if the refresh failed, a banner stays on top (M15). Below it one
 * scroll area, so at a large font the buttons stay reachable (same pattern as
 * StationsFiltersFrame, not shared: there the chips scroll with the message).
 */
export function EmptyStations({ view, onRetry, ...noStations }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.screen}>
      {view.refreshFailed && (
        <RefreshFailedBanner
          message={t("stations.refreshFailedEmpty", { time: formatTimeOfDay(view.fetchedAt) })}
          onRetry={onRetry}
          retrying={view.refreshing}
        />
      )}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* A row, so the screen's flex: 1 fills the width and stretches over the height of its
            content. In a column it would collapse in the scroll area and not centre the message. */}
        <View style={styles.body}>
          <NoStations {...noStations} />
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
