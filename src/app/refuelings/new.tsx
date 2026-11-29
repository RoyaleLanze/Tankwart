import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { DraftRestoredSnackbar } from "@/components/DraftRestoredSnackbar";
import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefuelingForm } from "@/components/RefuelingForm";
import { useUserId } from "@/features/auth/hooks/sessionContext";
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
  const userId = useUserId();
  const vehicle = useActiveVehicle();
  const refuelings = useRefuelings(vehicle?.id);

  // The guard in the root layout opens this screen only with a vehicle. This covers the moment
  // after the last vehicle is removed, until the router has moved to the onboarding.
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
  // The key restarts the form (new id, new defaults, draft read again) if the user or the active
  // vehicle changes while it is open.
  return (
    <NewRefuelingForm
      key={`${userId}:${vehicle.id}`}
      userId={userId}
      vehicle={vehicle}
      refuelings={refuelings.data}
    />
  );
}

/** The form reads its start values once, so it is only shown once the refuelings are known. */
function NewRefuelingForm({
  userId,
  vehicle,
  refuelings,
}: {
  userId: string;
  vehicle: Vehicle;
  refuelings: readonly Refueling[];
}) {
  const { t } = useTranslation();
  const { submit, showRestored, dismissRestored, discardDraft, ...formProps } = useNewRefuelingForm(
    userId,
    vehicle,
    refuelings,
  );
  const saveAndLeave = useSaveAndLeave(submit, formProps.isSubmitting);
  return (
    <>
      <RefuelingForm
        {...formProps}
        amountsHint={t("refuelingForm.amountsHint")}
        onSubmit={saveAndLeave}
      />
      <DraftRestoredSnackbar
        visible={showRestored}
        onDiscard={discardDraft}
        onDismiss={dismissRestored}
      />
    </>
  );
}
