import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { RefuelingNoticeSnackbar } from "@/components/RefuelingNoticeSnackbar";
import { YearStatsContent } from "@/components/YearStatsContent";
import { useRefuelingNotice } from "@/features/refuelings/hooks/useRefuelingNotice";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import { useYearStats } from "@/features/stats/hooks/useYearStats";
import { yearOf } from "@/features/stats/logic/yearChart";
import { shiftYear } from "@/features/stats/logic/yearRange";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";
import { useToday } from "@/lib/useToday";
import { useUserRetry } from "@/lib/useUserRetry";

/** Statistics of the active vehicle: the year chart (M12). */
export default function StatsScreen() {
  const { t } = useTranslation();
  const vehicle = useActiveVehicle();
  const notice = useRefuelingNotice();

  return (
    <View style={styles.screen}>
      {/* Only without a vehicle while signed out: the root layout shows the tabs only with one. */}
      {vehicle ? <Stats vehicle={vehicle} /> : <LoadingScreen label={t("yearChart.loading")} />}
      <RefuelingNoticeSnackbar {...notice} placement="aboveNavigationBar" />
    </View>
  );
}

function Stats({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation();
  const router = useRouter();
  const today = useToday();
  const currentYear = yearOf(today);
  // Until the user moves the year, the current year is shown, also after a year change.
  // Once moved, the chosen year stays (there is no reset).
  const [chosenYear, setYear] = useState<number>();
  const requestedYear = chosenYear ?? currentYear;
  const { stats, range, isEmpty, isError, refetch } = useYearStats(
    vehicle,
    requestedYear,
    currentYear,
  );
  const { retry, retrying } = useUserRetry(refetch);

  if (stats === undefined) {
    return isError ? (
      <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={retry} />
    ) : (
      <LoadingScreen label={t("yearChart.loading")} />
    );
  }

  // Reloading failed, but there is data to show: tell the user instead of hiding the failure.
  const banner = isError && (
    <RefreshFailedBanner message={t("common.refreshFailed")} onRetry={retry} retrying={retrying} />
  );

  if (isEmpty) {
    return (
      <>
        {banner}
        <MessageScreen
          icon="chart-box-outline"
          message={t("yearChart.empty")}
          actionLabel={t("refuelingForm.fabLabel")}
          onAction={() => router.navigate("/refuelings/new")}
        />
      </>
    );
  }

  return (
    <>
      {banner}
      <YearStatsContent
        stats={stats}
        today={today}
        range={range}
        onMoveYear={(offset) => setYear(shiftYear(stats.year, offset, range))}
        onCompareMonths={() => router.push("/stats/compare")}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
