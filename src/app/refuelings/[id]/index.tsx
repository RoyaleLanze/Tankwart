import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { AppBar, type AppBarAction } from "@/components/AppBar";
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { RefuelingDetail } from "@/components/RefuelingDetail";
import { useRefuelingDeletion } from "@/features/refuelings/hooks/useRefuelingDeletion";
import { useRefuelingDetail } from "@/features/refuelings/hooks/useRefuelingDetail";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";

/** One refueling of the active vehicle: facts, consumption, receipt; edit and delete (M3, M7). */
export default function RefuelingDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicle = useActiveVehicle();

  // Practically only while signed out: the root layout shows the tabs only with a vehicle.
  if (!vehicle) {
    return (
      <MessageScreen
        icon="car-off"
        message={t("refuelingForm.noVehicleFound")}
        actionLabel={t("refuelingForm.toHome")}
        onAction={() => router.replace("/")}
      />
    );
  }
  return <Detail vehicle={vehicle} id={id} />;
}

/**
 * Like the edit screen, this one owns the delete flow and stays mounted while the list drops the
 * refueling, so the delete request can still close the screen and "deleting" shows instead of
 * "not found". The app bar is drawn here (not by the stack) so it has the actions and stays
 * visible in every state.
 */
function Detail({ vehicle, id }: { vehicle: Vehicle; id: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { isLoaded, entry, receipt, isError, refetch } = useRefuelingDetail(vehicle, id);
  const deletion = useRefuelingDeletion(vehicle.id);

  const actions: AppBarAction[] = entry
    ? [
        {
          icon: "pencil-outline",
          label: t("refuelingDetail.edit"),
          onPress: () => router.navigate(`/refuelings/${id}/edit`),
        },
        { icon: "delete-outline", label: t("refuelingDetail.delete"), onPress: deletion.open },
      ]
    : [];

  return (
    <View style={styles.screen}>
      <AppBar title={t("refuelingDetail.title")} onBack={deletion.leave} actions={actions} />
      {/* TalkBack would otherwise read the screen behind the open dialog. */}
      <View
        style={styles.screen}
        importantForAccessibility={deletion.isConfirming ? "no-hide-descendants" : "auto"}
      >
        {entry ? (
          <>
            {isError && <RefreshFailedBanner onRetry={() => refetch()} />}
            <RefuelingDetail
              refueling={entry.refueling}
              consumption={entry.consumption}
              receipt={receipt}
            />
          </>
        ) : (
          <NoEntry
            isLoaded={isLoaded}
            isError={isError}
            isDeleting={deletion.isDeleting || deletion.isDeleted}
            onRetry={() => refetch()}
            onHome={() => router.replace("/")}
          />
        )}
      </View>
      {entry && <ConfirmDeleteDialog {...deletion.dialogProps(entry.refueling.id)} />}
    </View>
  );
}

type NoEntryProps = {
  isLoaded: boolean;
  isError: boolean;
  isDeleting: boolean;
  onRetry: () => void;
  onHome: () => void;
};

/** Loading, load error or not found: everything shown instead of the refueling (M15). */
function NoEntry({ isLoaded, isError, isDeleting, onRetry, onHome }: NoEntryProps) {
  const { t } = useTranslation();
  if (!isLoaded) {
    return isError ? (
      <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={onRetry} />
    ) : (
      <LoadingScreen label={t("refuelingForm.loading")} />
    );
  }
  if (isDeleting) return <LoadingScreen label={t("refuelingForm.deleting")} />;
  // Deleted on another device, or an old link.
  return (
    <MessageScreen
      icon="gas-station-off-outline"
      message={t("refuelingForm.notFound")}
      actionLabel={t("refuelingForm.toHome")}
      onAction={onHome}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
