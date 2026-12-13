import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { AppBar, type AppBarAction } from "@/components/AppBar";
import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { MonthComparisonContent } from "@/components/MonthComparisonContent";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { RefuelingNoticeSnackbar } from "@/components/RefuelingNoticeSnackbar";
import { useExportRefuelings } from "@/features/refuelings/hooks/useExportRefuelings";
import { useRefuelingNotice } from "@/features/refuelings/hooks/useRefuelingNotice";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import { useMonthComparison } from "@/features/stats/hooks/useMonthComparison";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";
import { useUserRetry } from "@/lib/useUserRetry";

/** Month comparison of the active vehicle: two months, differences and savings (M13). */
export default function CompareScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const vehicle = useActiveVehicle();
  // Like the stack header: a back arrow only if there is a screen to go back to.
  const onBack = router.canGoBack() ? () => router.back() : undefined;

  return (
    <View style={styles.screen}>
      {/* Only without a vehicle while signed out: the root layout shows this screen only with one. */}
      {vehicle ? (
        <Compare vehicle={vehicle} onBack={onBack} />
      ) : (
        <>
          <AppBar title={t("comparison.title")} onBack={onBack} />
          <LoadingScreen label={t("comparison.loading")} />
        </>
      )}
    </View>
  );
}

/** The app bar is drawn here, not by the stack: it has the export (ADR 0024) and shows in every state. */
function Compare({ vehicle, onBack }: { vehicle: Vehicle; onBack?: () => void }) {
  const { t } = useTranslation();
  const csvExport = useExportRefuelings(vehicle);
  const notice = useRefuelingNotice();
  const actions: AppBarAction[] = csvExport.onExport
    ? [
        {
          icon: "share-variant",
          label: t("export.action"),
          onPress: csvExport.onExport,
          disabled: csvExport.isExporting,
        },
      ]
    : [];
  // One snackbar for the screen: the export error (with "try again") wins over a notice.
  const isExportShown = csvExport.isErrorVisible || !notice.isVisible;
  const snackbar = isExportShown
    ? {
        message: csvExport.errorMessage || notice.message,
        isVisible: csvExport.isErrorVisible,
        dismiss: csvExport.dismissError,
        action: csvExport.errorAction,
      }
    : notice;

  return (
    <>
      <AppBar title={t("comparison.title")} onBack={onBack} actions={actions} />
      <CompareBody vehicle={vehicle} />
      <RefuelingNoticeSnackbar {...snackbar} placement="bottom" />
    </>
  );
}

function CompareBody({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { comparison, months, canMoveLater, moveMonth, isEmpty, isError, refetch } =
    useMonthComparison(vehicle);
  const { retry, retrying } = useUserRetry(refetch);

  if (comparison === undefined) {
    return isError ? (
      <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={retry} />
    ) : (
      <LoadingScreen label={t("comparison.loading")} />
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
          icon="gas-station-outline"
          message={t("comparison.empty")}
          actionLabel={t("refuelingForm.fabLabel")}
          onAction={() => router.navigate("/refuelings/new")}
        />
      </>
    );
  }

  return (
    <>
      {banner}
      <MonthComparisonContent
        comparison={comparison}
        months={months}
        canMoveLater={canMoveLater}
        onMoveMonth={moveMonth}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
