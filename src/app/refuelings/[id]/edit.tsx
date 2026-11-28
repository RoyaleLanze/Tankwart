import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefuelingForm } from "@/components/RefuelingForm";
import { useEditRefuelingForm } from "@/features/refuelings/hooks/useEditRefuelingForm";
import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import { useSaveAndLeave } from "@/features/refuelings/hooks/useSaveAndLeave";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import type { Refueling } from "@/features/refuelings/types";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";

/**
 * Editing a refueling of the active vehicle (M3). It comes from the cached list, not a request
 * of its own. A save that finds the row gone loads the list again, so the refueling disappears
 * from it and this screen switches to "not found" by itself.
 */
export default function EditRefuelingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicle = useActiveVehicle();
  const refuelings = useRefuelings(vehicle?.id);
  const goHome = () => router.replace("/");

  // Practically only while signed out: the root layout shows the tabs only with a vehicle.
  if (!vehicle) {
    return (
      <MessageScreen
        icon="car-off"
        message={t("refuelingForm.noVehicleFound")}
        actionLabel={t("refuelingForm.toHome")}
        onAction={goHome}
      />
    );
  }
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
    // Deleted on another device, or an old link. The "edit" title would be wrong, so none is shown.
    return (
      <>
        <Stack.Screen options={{ title: "" }} />
        <MessageScreen
          icon="gas-station-off-outline"
          message={t("refuelingForm.notFound")}
          actionLabel={t("refuelingForm.toHome")}
          onAction={goHome}
        />
      </>
    );
  }
  return <EditRefuelingForm vehicle={vehicle} refuelings={list} refueling={refueling} />;
}

/** The form reads its start values once, so it is only shown once the refueling is known. */
function EditRefuelingForm({
  vehicle,
  refuelings,
  refueling,
}: {
  vehicle: Vehicle;
  refuelings: readonly Refueling[];
  refueling: Refueling;
}) {
  const { t } = useTranslation();
  const { submit, ...formProps } = useEditRefuelingForm(vehicle, refuelings, refueling);
  const saveAndLeave = useSaveAndLeave(submit, formProps.isSubmitting);
  return (
    <RefuelingForm
      {...formProps}
      amountsHint={t("refuelingForm.editAmountsHint")}
      onSubmit={saveAndLeave}
    />
  );
}
