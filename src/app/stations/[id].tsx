import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { StationDetailContent } from "@/components/StationDetailContent";
import { RetryErrorScreen } from "@/components/StationsErrorScreen";
import { StationsRefreshBanner } from "@/components/StationsRefreshBanner";
import { useStationCosts } from "@/features/stations/hooks/useStationCosts";
import { useStationDetail } from "@/features/stations/hooks/useStationDetail";
import { useStationRoute } from "@/features/stations/hooks/useStationRoute";
import { parseCostRoute } from "@/features/stations/logic/detailCosts";
import { stationsErrorText } from "@/features/stations/messages";
import { formatTimeOfDay } from "@/lib/format";
import { useUserRetry } from "@/lib/useUserRetry";

/**
 * One station with prices and opening times (M11). The app bar comes from the stack. The list
 * passes the distance and the fuel it was sorted for; they feed the cost of a refill (#100).
 */
export default function StationDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id, distance, fuel } = useLocalSearchParams<{
    id: string;
    distance?: string;
    fuel?: string;
  }>();
  const { data, error, isError, refetch } = useStationDetail(id);
  const { retry, retrying } = useUserRetry(refetch);
  const costRoute = parseCostRoute(distance, fuel);
  const costs = useStationCosts(data, costRoute);
  const route = useStationRoute(data);

  if (data) {
    return (
      <View style={styles.screen}>
        {/* The station name is the title: one title per screen (design-system.md → TopAppBar). */}
        <Stack.Screen options={{ title: data.name }} />
        {isError ? (
          <StationsRefreshBanner
            code={error?.code}
            message={t("stations.refreshFailed", { time: formatTimeOfDay(data.fetchedAt) })}
            time={formatTimeOfDay(data.fetchedAt)}
            onRetry={retry}
            retrying={retrying}
          />
        ) : null}
        <StationDetailContent
          station={data}
          costs={costs}
          highlightFuel={costRoute?.fuelType}
          route={{
            onPress: route.open,
            failed: route.failed,
            onDismissFailure: route.dismissFailure,
          }}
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
  if (error) return <RetryErrorScreen code={error.code} onRetry={retry} />;
  return <LoadingScreen label={t("stationDetail.loading")} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
