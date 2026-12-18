import { useTranslation } from "react-i18next";

import { DraftRestoredSnackbar } from "@/components/DraftRestoredSnackbar";
import { RefuelingForm } from "@/components/RefuelingForm";
import { formatTimeOfDay } from "@/lib/format";
import { useNewRefuelingForm } from "@/features/refuelings/hooks/useNewRefuelingForm";
import { useSaveAndLeave } from "@/features/refuelings/hooks/useSaveAndLeave";
import type { RefuelHereStation } from "@/features/refuelings/logic/prefill";
import type { Refueling } from "@/features/refuelings/types";
import type { Vehicle } from "@/features/vehicles/types";

const HISTORY_ROUTE = "/history";

export type NewRefuelingFormProps = {
  userId: string;
  vehicle: Vehicle;
  refuelings: readonly Refueling[];
  /** Set when the form is opened with "Refuel here" (M11). */
  station?: RefuelHereStation;
};

/** The form reads its start values once, so it is only shown once the refuelings are known. */
export function NewRefuelingForm({ userId, vehicle, refuelings, station }: NewRefuelingFormProps) {
  const { t } = useTranslation();
  const { submit, showRestored, dismissRestored, discardDraft, priceOrigin, ...formProps } =
    useNewRefuelingForm(userId, vehicle, refuelings, station);
  const originText = priceOrigin && {
    station: priceOrigin.stationName,
    time: formatTimeOfDay(priceOrigin.fetchedAt),
  };
  // After "Refuel here" the history is the next stop; Back from there must not reopen the form.
  const saveAndLeave = useSaveAndLeave(submit, formProps.isSubmitting, station && HISTORY_ROUTE);
  return (
    <>
      <RefuelingForm
        {...formProps}
        amountsHint={t("refuelingForm.amountsHint")}
        priceHint={
          originText
            ? {
                text: t("refuelingForm.priceOrigin", originText),
                spoken: t("refuelingForm.priceOriginSpoken", originText),
              }
            : undefined
        }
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
