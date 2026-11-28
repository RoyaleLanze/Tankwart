import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefuelingForm } from "@/components/RefuelingForm";
import { useNewRefuelingForm } from "@/features/refuelings/hooks/useNewRefuelingForm";
import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import { useSaveAndLeave } from "@/features/refuelings/hooks/useSaveAndLeave";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import type { Refueling } from "@/features/refuelings/types";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";

/** Adding a refueling for the active vehicle (M3). The M4 rules need its other refuelings. */
export default function NewRefuelingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const vehicle = useActiveVehicle();
  const refuelings = useRefuelings(vehicle?.id);

  // Practically only while signed out: the root layout shows the tabs only with a vehicle.
  if (!vehicle) {
    return (
      <MessageScreen
        icon="car-off"
        message={t("refuelingForm.noVehicle")}
        actionLabel={t("refuelingForm.addVehicle")}
        onAction={() => router.replace("/vehicles/new")}
      />
    );
  }
  // Not isPending: with a vehicle the query runs, so no data and no error means loading.
  if (refuelings.data === undefined) {
    return refuelings.isError ? (
      <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={() => refuelings.refetch()} />
    ) : (
      <LoadingScreen label={t("refuelingForm.loading")} />
    );
  }
  // The key restarts the form (new id, new defaults) if the active vehicle changes while it is open.
  return <NewRefuelingForm key={vehicle.id} vehicle={vehicle} refuelings={refuelings.data} />;
}

/** The form reads its start values once, so it is only shown once the refuelings are known. */
function NewRefuelingForm({
  vehicle,
  refuelings,
}: {
  vehicle: Vehicle;
  refuelings: readonly Refueling[];
}) {
  const { t } = useTranslation();
  const { submit, ...formProps } = useNewRefuelingForm(vehicle, refuelings);
  const saveAndLeave = useSaveAndLeave(submit, formProps.isSubmitting);
  return (
    <RefuelingForm
      {...formProps}
      amountsHint={t("refuelingForm.amountsHint")}
      onSubmit={saveAndLeave}
    />
  );
}
