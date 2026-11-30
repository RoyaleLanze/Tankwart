import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { StationDetailContent } from "@/components/StationDetailContent";
import { useStationDetail } from "@/features/stations/hooks/useStationDetail";
import { stationsErrorText } from "@/features/stations/messages";

/** One station with prices and opening times (M11). The app bar comes from the stack. */
export default function StationDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, isError, refetch } = useStationDetail(id);

  if (data) {
    return (
      <View style={styles.screen}>
        {isError ? (
          <RefreshFailedBanner
            message={t("stationDetail.refreshFailed")}
            onRetry={() => refetch()}
          />
        ) : null}
        <StationDetailContent station={data} />
      </View>
    );
  }
  if (error)
    return <ErrorScreen message={stationsErrorText(error.code)} onRetry={() => refetch()} />;
  return <LoadingScreen label={t("stationDetail.loading")} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
