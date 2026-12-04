import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { StationDetailContent } from "@/components/StationDetailContent";
import { useStationDetail } from "@/features/stations/hooks/useStationDetail";
import { stationsErrorText } from "@/features/stations/messages";
import { formatTimeOfDay } from "@/lib/format";
import { useUserRetry } from "@/lib/useUserRetry";

/** One station with prices and opening times (M11). The app bar comes from the stack. */
export default function StationDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, isError, refetch } = useStationDetail(id);
  const { retry, retrying } = useUserRetry(refetch);

  if (data) {
    return (
      <View style={styles.screen}>
        {/* The station name is the title: one title per screen (design-system.md → TopAppBar). */}
        <Stack.Screen options={{ title: data.name }} />
        {isError ? (
          <RefreshFailedBanner
            message={t("stations.refreshFailed", { time: formatTimeOfDay(data.fetchedAt) })}
            onRetry={retry}
            retrying={retrying}
          />
        ) : null}
        <StationDetailContent
          station={data}
          // navigate, not push: a second tap while the form opens must not stack another form.
          onRefuel={() =>
            router.navigate({ pathname: "/refuelings/new", params: { stationId: data.id } })
          }
        />
      </View>
    );
  }
  if (error?.code === "stationNotFound") {
    return (
      <MessageScreen
        icon="gas-station-off-outline"
        message={stationsErrorText(error.code)}
        actionLabel={t("common.back")}
        onAction={() => (router.canGoBack() ? router.back() : router.replace("/stations"))}
      />
    );
  }
  if (error)
    return <ErrorScreen message={stationsErrorText(error.code)} onRetry={retry} />;
  return <LoadingScreen label={t("stationDetail.loading")} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
