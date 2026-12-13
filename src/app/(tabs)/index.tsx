import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { ErrorScreen } from "@/components/ErrorScreen";
import { HomeOverviewContent } from "@/components/HomeOverviewContent";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { RefuelingFab } from "@/components/RefuelingFab";
import { RefuelingNoticeSnackbar } from "@/components/RefuelingNoticeSnackbar";
import { useHistory } from "@/features/refuelings/hooks/useHistory";
import { useRefuelingNotice } from "@/features/refuelings/hooks/useRefuelingNotice";
import { HOME_RECENT_COUNT, latestEntries } from "@/features/refuelings/logic/history";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import { useHomeOverview } from "@/features/stats/hooks/useHomeOverview";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";
import { useUserRetry } from "@/lib/useUserRetry";

/** Home: this month's spending and the key figures of the active vehicle (M8). */
export default function HomeScreen() {
  const { t } = useTranslation();
  const vehicle = useActiveVehicle();
  const notice = useRefuelingNotice();

  return (
    <View style={styles.screen}>
      {/* No vehicle only while the guard closes the tabs (sign-out, last vehicle deleted). */}
      {vehicle ? <Home vehicle={vehicle} /> : <LoadingScreen label={t("home.loading")} />}
      <RefuelingNoticeSnackbar {...notice} placement="aboveFab" />
    </View>
  );
}

function Home({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { overview, rangeKm, manufacturerComparison, isEmpty, isError, refetch } =
    useHomeOverview(vehicle);
  // Same cached list as the overview: the history hook only adds the rows' consumption and badges.
  const { sections, insights, bargains } = useHistory(vehicle);
  const { retry, retrying } = useUserRetry(refetch);

  if (overview === undefined) {
    return (
      <>
        {isError ? (
          <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={retry} />
        ) : (
          <LoadingScreen label={t("home.loading")} />
        )}
        <RefuelingFab />
      </>
    );
  }

  // Reloading failed, but there is data to show: tell the user instead of hiding the failure.
  const banner = isError && (
    <RefreshFailedBanner
      message={t("common.refreshFailed")}
      onRetry={retry}
      retrying={retrying}
    />
  );

  if (isEmpty) {
    // No FAB here: the button of the message is the one primary action.
    return (
      <>
        {banner}
        <MessageScreen
          icon="gas-station-outline"
          message={t("home.empty")}
          actionLabel={t("refuelingForm.fabLabel")}
          onAction={() => router.navigate("/refuelings/new")}
        />
      </>
    );
  }

  return (
    <>
      {banner}
      <HomeOverviewContent
        overview={overview}
        rangeKm={rangeKm}
        manufacturerComparison={manufacturerComparison}
        recent={sections ? latestEntries(sections, HOME_RECENT_COUNT) : []}
        insights={insights}
        bargains={bargains}
        onOpenRefueling={(id) => router.navigate(`/refuelings/${id}`)}
        onOpenHistory={() => router.navigate("/history")}
      />
      <RefuelingFab />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
