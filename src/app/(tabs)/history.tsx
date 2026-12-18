import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { ErrorScreen } from "@/components/ErrorScreen";
import { HistoryFilters } from "@/components/HistoryFilters";
import { HistoryList } from "@/components/HistoryList";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { RefuelingFab } from "@/components/RefuelingFab";
import { RefuelingNoticeSnackbar } from "@/components/RefuelingNoticeSnackbar";
import { useHistory } from "@/features/refuelings/hooks/useHistory";
import { useRefuelingNotice } from "@/features/refuelings/hooks/useRefuelingNotice";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";
import { useUserRetry } from "@/lib/useUserRetry";

/** History of the active vehicle, grouped by month (M6). */
export default function HistoryScreen() {
  const { t } = useTranslation();
  const vehicle = useActiveVehicle();
  const notice = useRefuelingNotice();

  return (
    <View style={styles.screen}>
      {/* No vehicle only while the guard closes the tabs (sign-out, last vehicle deleted). */}
      {vehicle ? (
        <History key={vehicle.id} vehicle={vehicle} />
      ) : (
        <LoadingScreen label={t("history.loading")} />
      )}
      <RefuelingNoticeSnackbar {...notice} placement="aboveFab" />
    </View>
  );
}

function History({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation();
  const router = useRouter();
  const history = useHistory(vehicle);
  const { sections, bargains, insights, isError, refetch } = history;
  const { retry, retrying } = useUserRetry(refetch);

  if (sections === undefined) {
    return (
      <>
        {isError ? (
          <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={retry} />
        ) : (
          <LoadingScreen label={t("history.loading")} />
        )}
        <RefuelingFab />
      </>
    );
  }
  // Reloading failed, but there is data to show: tell the user instead of hiding the failure.
  const banner = isError && (
    <RefreshFailedBanner message={t("common.refreshFailed")} onRetry={retry} retrying={retrying} />
  );

  if (!history.hasEntries) {
    // No FAB here: the button of the message is the one primary action.
    return (
      <>
        {banner}
        <MessageScreen
          icon="gas-station-outline"
          message={t("history.empty")}
          actionLabel={t("refuelingForm.fabLabel")}
          onAction={() => router.navigate("/refuelings/new")}
        />
      </>
    );
  }

  return (
    <>
      {banner}
      <HistoryFilters
        filters={history.filters}
        stations={history.stations}
        onStationChange={history.setStationKey}
        onPeriodChange={history.setPeriod}
      />
      {sections.length === 0 ? (
        // The filters hide everything: say so and offer the way back (M15). No FAB here either.
        <MessageScreen
          icon="filter-off-outline"
          message={t("history.filters.noMatch")}
          actionLabel={t("history.filters.reset")}
          onAction={history.resetFilters}
        />
      ) : (
        <>
          <HistoryList sections={sections} bargains={bargains} insights={insights} />
          <RefuelingFab />
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
