import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { NewRefuelingForm } from "@/components/NewRefuelingForm";
import { PrefilledRefuelingForm } from "@/components/PrefilledRefuelingForm";
import { useUserId } from "@/features/auth/hooks/sessionContext";
import { useRefuelings } from "@/features/refuelings/hooks/useRefuelings";
import { LOAD_ERROR_TEXT } from "@/features/refuelings/messages";
import { useActiveVehicle } from "@/features/vehicles/hooks/useActiveVehicle";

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
