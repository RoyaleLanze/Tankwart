import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { YearStatsContent } from "@/components/YearStatsContent";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import { useYearStats } from "@/features/stats/hooks/useYearStats";
import { yearOf } from "@/features/stats/logic/yearChart";
import { shiftYear, yearRange } from "@/features/stats/logic/yearRange";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";
import { todayIsoDate } from "@/lib/today";

/** Statistics of the active vehicle: the year chart (M12). */
export default function StatsScreen() {
  const { t } = useTranslation();
  const vehicle = useActiveVehicle();

  return (
    <View style={styles.screen}>
      {/* Only without a vehicle while signed out: the root layout shows the tabs only with one. */}
      {vehicle ? <Stats vehicle={vehicle} /> : <LoadingScreen label={t("yearChart.loading")} />}
    </View>
  );
}

function Stats({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation();
  const router = useRouter();
  const today = todayIsoDate();
  const currentYear = yearOf(today);
  const [year, setYear] = useState(currentYear);
  const { stats, firstYear, isEmpty, isError, refetch } = useYearStats(vehicle, year);
  const range = yearRange(firstYear, currentYear);

  if (stats === undefined) {
    return isError ? (
      <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={() => refetch()} />
    ) : (
      <LoadingScreen label={t("yearChart.loading")} />
    );
  }

  if (isEmpty) {
    return (
      <MessageScreen
        icon="chart-box-outline"
        message={t("yearChart.empty")}
        actionLabel={t("refuelingForm.fabLabel")}
        onAction={() => router.navigate("/refuelings/new")}
      />
    );
  }

  return (
    <>
      {isError && (
        <RefreshFailedBanner message={t("yearChart.refreshFailed")} onRetry={() => refetch()} />
      )}
      <YearStatsContent
        stats={stats}
        today={today}
        range={range}
        onMoveYear={(offset) => setYear(shiftYear(year, offset, range))}
        onCompareMonths={() => router.push("/stats/compare")}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
