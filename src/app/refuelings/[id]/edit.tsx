import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefuelingForm } from "@/components/RefuelingForm";
import { useEditRefuelingForm } from "@/features/refuelings/hooks/useEditRefuelingForm";
import { useRefuelingDeletion } from "@/features/refuelings/hooks/useRefuelingDeletion";
import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import { useSaveAndLeave } from "@/features/refuelings/hooks/useSaveAndLeave";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import type { Refueling } from "@/features/refuelings/types";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";

const HISTORY_ROUTE = "/history";

/** Editing a refueling of the active vehicle (M3). */
export default function EditRefuelingScreen() {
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
  return <EditRefueling vehicle={vehicle} id={id} />;
}

/**
 * The refueling comes from the cached list, not a request of its own. Deleting is started here
 * and not in the form: once the list drops the refueling, the form is replaced, but this
 * component stays mounted. So the `onSuccess` of the delete request still runs and calls
 * `leave`, and the `!refueling` branch shows the loading state until the screen is closed
 * instead of "not found". A save that finds the row gone loads the list again and ends in "not
 * found" as well.
 */
function EditRefueling({ vehicle, id }: { vehicle: Vehicle; id: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const refuelings = useRefuelings(vehicle.id);
  // After deleting, back to the history: one step back would land on the detail of the deleted entry.
  const deletion = useRefuelingDeletion(vehicle.id, HISTORY_ROUTE);

  const list = refuelings.data;
  // Not isPending: with a vehicle the query runs, so no data and no error means loading.
  if (list === undefined) {
    return refuelings.isError ? (
      <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={() => refuelings.refetch()} />
    ) : (
      <LoadingScreen label={t("refuelingForm.loading")} />
    );
  }
  const refueling = list.find((candidate) => candidate.id === id);
  if (!refueling) {
    if (deletion.isDeleting || deletion.isDeleted) {
      return <LoadingScreen label={t("refuelingForm.deleting")} />;
    }
    // Deleted on another device, or an old link. The "edit" title would be wrong, so none is shown.
    return (
      <>
        <Stack.Screen options={{ title: "" }} />
        <MessageScreen
          icon="gas-station-off-outline"
          message={t("refuelingForm.notFound")}
          actionLabel={t("refuelingForm.toHome")}
          onAction={() => router.replace("/")}
        />
      </>
    );
  }

  return (
    <>
      {/* TalkBack would otherwise read the form behind the open dialog. */}
      <View
        style={styles.form}
        importantForAccessibility={deletion.isConfirming ? "no-hide-descendants" : "auto"}
      >
        <EditRefuelingForm
          vehicle={vehicle}
          refuelings={list}
          refueling={refueling}
          onDelete={deletion.open}
          isDeleting={deletion.isDeleting}
        />
      </View>
      <ConfirmDeleteDialog {...deletion.dialogProps(refueling.id)} />
    </>
  );
}

/** The form reads its start values once, so it is only shown once the refueling is known. */
function EditRefuelingForm({
  vehicle,
  refuelings,
  refueling,
  onDelete,
  isDeleting,
}: {
  vehicle: Vehicle;
  refuelings: readonly Refueling[];
  refueling: Refueling;
  onDelete: () => void;
  isDeleting: boolean;
}) {
  const { t } = useTranslation();
  const { submit, ...formProps } = useEditRefuelingForm(vehicle, refuelings, refueling);
  const saveAndLeave = useSaveAndLeave(submit, formProps.isSubmitting);

  return (
    <RefuelingForm
      {...formProps}
      amountsHint={t("refuelingForm.editAmountsHint")}
      onSubmit={saveAndLeave}
      onDelete={onDelete}
      isDeleting={isDeleting}
    />
  );
}

const styles = StyleSheet.create({
  form: {
    flex: 1,
  },
});
