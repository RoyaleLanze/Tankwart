import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { RefuelingForm } from "@/components/RefuelingForm";
import { SyncStateNotice } from "@/components/SyncStateNotice";
import {
  type FailedRefueling,
  useFailedRefuelingValues,
} from "@/features/refuelings/hooks/failedRefuelings";
import { useCorrectRefuelingForm } from "@/features/refuelings/hooks/useCorrectRefuelingForm";
import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import { useSaveAndLeave } from "@/features/refuelings/hooks/useSaveAndLeave";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import type { Refueling } from "@/features/refuelings/types";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";

/** Correcting a refueling of the active vehicle whose send failed (ADR 0023). */
export default function CorrectRefuelingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicle = useActiveVehicle();
  const failed = useFailedRefuelingValues(id);
  const refuelings = useRefuelings(vehicle?.id);

  // Discarded or sent meanwhile, another vehicle is active, or an old link.
  if (!vehicle || failed?.vehicleId !== vehicle.id) {
    return (
      <MessageScreen
        icon="gas-station-off-outline"
        message={t("refuelingForm.notFound")}
        actionLabel={t("common.toHome")}
        onAction={() => router.replace("/")}
      />
    );
  }
  // The M4 rules need the other refuelings. No data and no error means loading.
  if (refuelings.data === undefined) {
    return refuelings.isError ? (
      <ErrorScreen message={LOAD_ERROR_TEXT} onRetry={() => refuelings.refetch()} />
    ) : (
      <LoadingScreen label={t("refuelingForm.loading")} />
    );
  }
  return <CorrectRefuelingForm vehicle={vehicle} refuelings={refuelings.data} failed={failed} />;
}

type FormProps = {
  vehicle: Vehicle;
  refuelings: readonly Refueling[];
  failed: FailedRefueling;
};

/**
 * The form reads its start values once, so it is only shown once the refuelings are known. Why
 * sending failed stays on top, so the user knows what to correct.
 */
function CorrectRefuelingForm({ vehicle, refuelings, failed }: FormProps) {
  const { t } = useTranslation();
  const { submit, ...formProps } = useCorrectRefuelingForm(vehicle, refuelings, failed);
  const saveAndLeave = useSaveAndLeave(submit, formProps.isSubmitting);
  return (
    <RefuelingForm
      {...formProps}
      header={<SyncStateNotice syncState="failed" syncError={failed.syncError} />}
      amountsHint={t("refuelingForm.amountsHint")}
      onSubmit={saveAndLeave}
    />
  );
}
