import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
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
import type { PrefillStation } from "@/features/refuelings/logic/prefill";
import type { Refueling } from "@/features/refuelings/types";
import { useStationDetail } from "@/features/stations/hooks/useStationDetail";
import { stationsErrorText } from "@/features/stations/messages";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";
import type { Vehicle } from "@/features/vehicles/types";

/**
 * Adding a refueling for the active vehicle (M3). The M4 rules need its other refuelings.
 * Opened from the station detail ("Hier tanken", M11) it gets the station id as parameter and
 * prefills the form with that station; the id is all that is in the URL.
 */
export default function NewRefuelingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ stationId?: string | string[] }>();
  // A repeated parameter (?stationId=a&stationId=b) is ignored instead of guessing which one counts.
  const stationId = typeof params.stationId === "string" ? params.stationId : undefined;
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
        actionLabel={t("vehicles.add")}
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
  // The key restarts the form (new id, new defaults, draft read again) if the user, the active
  // vehicle or the chosen station changes while it is open.
  const formProps = { userId, vehicle, refuelings: refuelings.data };
  const key = `${userId}:${vehicle.id}:${stationId ?? ""}`;
  return stationId ? (
    <PrefilledRefuelingForm key={key} stationId={stationId} {...formProps} />
  ) : (
    <NewRefuelingForm key={key} {...formProps} />
  );
}

const HISTORY_ROUTE = "/history";

type FormProps = { userId: string; vehicle: Vehicle; refuelings: readonly Refueling[] };

/**
 * The form reads its start values once, so the station has to be there before it mounts. The
 * detail screen has just loaded it, so it normally comes from the cache. If it cannot be loaded,
 * the user can still record the refueling without it.
 */
function PrefilledRefuelingForm({ stationId, ...formProps }: FormProps & { stationId: string }) {
  const { t } = useTranslation();
  const { data, error, refetch } = useStationDetail(stationId);
  const [withoutStation, setWithoutStation] = useState(false);

  if (withoutStation) return <NewRefuelingForm {...formProps} />;
  if (data) return <NewRefuelingForm {...formProps} station={data} />;
  if (!error) return <LoadingScreen label={t("stationDetail.loading")} />;

  const skip = { label: t("refuelingForm.withoutStation"), onPress: () => setWithoutStation(true) };
  // Retrying cannot bring back a station that does not exist.
  return error.code === "stationNotFound" ? (
    <MessageScreen
      icon="gas-station-off-outline"
      message={stationsErrorText(error.code)}
      actionLabel={skip.label}
      onAction={skip.onPress}
    />
  ) : (
    <ErrorScreen
      message={stationsErrorText(error.code)}
      onRetry={() => void refetch()}
      secondaryAction={skip}
    />
  );
}

/** The form reads its start values once, so it is only shown once the refuelings are known. */
function NewRefuelingForm({
  userId,
  vehicle,
  refuelings,
  station,
}: FormProps & { station?: PrefillStation }) {
  const { t } = useTranslation();
  const { submit, showRestored, dismissRestored, discardDraft, ...formProps } = useNewRefuelingForm(
    userId,
    vehicle,
    refuelings,
    station,
  );
  // After "Refuel here" the history is the next stop; Back from there must not reopen the form.
  const saveAndLeave = useSaveAndLeave(submit, formProps.isSubmitting, station && HISTORY_ROUTE);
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
