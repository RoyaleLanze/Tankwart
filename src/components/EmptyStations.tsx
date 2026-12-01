import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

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

/** No station in the radius; if the refresh failed, a banner above says so (M15), the actions stay usable. */
export function EmptyStations({ view, onRetry, ...noStations }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.screen}>
      {view.refreshFailed && (
        <RefreshFailedBanner
          message={t("stations.refreshFailed", { time: formatTimeOfDay(view.fetchedAt) })}
          onRetry={onRetry}
          retrying={view.refreshing}
        />
      )}
      <NoStations {...noStations} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
