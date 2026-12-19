import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { AppBar, type AppBarAction } from "@/components/AppBar";
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { FailedRefuelingActions } from "@/components/FailedRefuelingActions";
import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefreshFailedBanner } from "@/components/RefreshFailedBanner";
import { RefuelingDetail } from "@/components/RefuelingDetail";
import { RefuelingNoticeSnackbar } from "@/components/RefuelingNoticeSnackbar";
import { useFailedRefuelingActions } from "@/features/refuelings/hooks/failedRefuelings";
import { useDiscardAndLeave } from "@/features/refuelings/hooks/useDiscardAndLeave";
import { useRefuelingDeletion } from "@/features/refuelings/hooks/useRefuelingDeletion";
import { useRefuelingDetail } from "@/features/refuelings/hooks/useRefuelingDetail";
import { useRefuelingNotice } from "@/features/refuelings/hooks/useRefuelingNotice";
import { canResend } from "@/features/refuelings/logic/failedActions";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import type { ListedRefueling } from "@/features/refuelings/types";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";
import { useUserRetry } from "@/lib/useUserRetry";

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
        actionLabel={t("common.toHome")}
        onAction={() => router.replace("/")}
      />
    );
  }
  return <Detail vehicle={vehicle} id={id} />;
}

/**
 * Like the edit screen, this one owns the delete flow and stays mounted while the list drops the
 * refueling, so the delete request can still close the screen and "deleting" shows instead of
 * "not found". The app bar is drawn here (not by the stack) so it stays visible in every state.
 */
function Detail({ vehicle, id }: { vehicle: Vehicle; id: string }) {
  const { t } = useTranslation();
  const { entry, insight, receipt, isLoaded, isError, refetch } = useRefuelingDetail(vehicle, id);
  const { retry, retrying } = useUserRetry(refetch);
  const deletion = useRefuelingDeletion(vehicle.id);
  // Shows "saved" after editing: the edit screen closes onto this one.
  const notice = useRefuelingNotice();
  // Gone from the queue while the screen closes: nothing to show, not "not found".
  const [isDiscarded, setIsDiscarded] = useState(false);

  return (
    <View style={styles.screen}>
      <DetailAppBar
        id={id}
        hasActions={entry !== undefined && !entry.refueling.syncState}
        onDelete={deletion.open}
        onBack={deletion.leave}
      />
      {/* TalkBack would otherwise read the screen behind the open dialog. */}
      <View
        style={styles.screen}
        importantForAccessibility={deletion.isConfirming ? "no-hide-descendants" : "auto"}
      >
        {entry ? (
          <>
            {isError ? (
              <RefreshFailedBanner
                message={t("common.refreshFailed")}
                onRetry={retry}
                retrying={retrying}
              />
            ) : null}
            <RefuelingDetail
              refueling={entry.refueling}
              consumption={entry.consumption}
              insight={insight}
              receipt={receipt}
              syncActions={
                entry.refueling.syncState === "failed" ? (
                  <FailedActions
                    refueling={entry.refueling}
                    onDiscarded={() => setIsDiscarded(true)}
                  />
                ) : null
              }
            />
          </>
        ) : (
          <NoEntry
            isDiscarded={isDiscarded}
            isLoaded={isLoaded}
            isError={isError}
            isDeleting={deletion.isDeleting || deletion.isDeleted}
            onRetry={retry}
          />
        )}
      </View>
      {entry ? (
        <ConfirmDeleteDialog {...deletion.dialogProps(entry.refueling.id, entry.refueling)} />
      ) : null}
      <RefuelingNoticeSnackbar {...notice} placement="bottom" />
    </View>
  );
}

type FailedActionsProps = { refueling: ListedRefueling; onDiscarded: () => void };

/** Correct, send again or discard a refueling whose send failed (ADR 0023). */
function FailedActions({ refueling, onDiscarded }: FailedActionsProps) {
  const router = useRouter();
  const { resend, discard } = useFailedRefuelingActions();
  const discardAndLeave = useDiscardAndLeave(discard);
  const { id, syncError } = refueling;
  return (
    <FailedRefuelingActions
      canResend={canResend(syncError ?? null)}
      onCorrect={() => router.navigate(`/refuelings/${id}/correct`)}
      onResend={() => resend(id)}
      onDiscard={() => {
        onDiscarded();
        discardAndLeave(id);
      }}
    />
  );
}

type DetailAppBarProps = {
  id: string;
  /** Edit and delete only make sense once the refueling is shown and on the server (ADR 0023). */
  hasActions: boolean;
  onDelete: () => void;
  onBack: () => void;
};

function DetailAppBar({ id, hasActions, onDelete, onBack }: DetailAppBarProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const actions: AppBarAction[] = hasActions
    ? [
        {
          icon: "pencil-outline",
          label: t("refuelingDetail.edit"),
          onPress: () => router.navigate(`/refuelings/${id}/edit`),
        },
        { icon: "delete-outline", label: t("refuelingDetail.delete"), onPress: onDelete },
      ]
    : [];
  return <AppBar title={t("refuelingDetail.title")} onBack={onBack} actions={actions} />;
}

type NoEntryProps = {
  isDiscarded: boolean;
  isLoaded: boolean;
  isError: boolean;
  isDeleting: boolean;
  onRetry: () => void;
};

/**
 * Everything shown instead of the refueling: nothing after discarding (the screen is closing),
 * deleting, load error, loading or not found (M15).
 */
function NoEntry({ isDiscarded, isLoaded, isError, isDeleting, onRetry }: NoEntryProps) {
  const { t } = useTranslation();
  const router = useRouter();
  if (isDiscarded) return null;
  if (isDeleting) return <LoadingScreen label={t("refuelingForm.deleting")} />;
  // Also with an old cache: after a failed reload "not found" would be a guess.
  if (isError) return <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={onRetry} />;
  if (!isLoaded) return <LoadingScreen label={t("refuelingForm.loading")} />;
  // Deleted on another device, or an old link.
  return (
    <MessageScreen
      icon="gas-station-off-outline"
      message={t("refuelingForm.notFound")}
      actionLabel={t("common.toHome")}
      onAction={() => router.replace("/")}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
