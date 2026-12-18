import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ErrorScreen } from "@/components/ErrorScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { NewRefuelingForm, type NewRefuelingFormProps } from "@/components/NewRefuelingForm";
import { useStationDetail } from "@/features/stations/hooks/useStationDetail";
import { stationsErrorText } from "@/features/stations/messages";

type Props = Omit<NewRefuelingFormProps, "station"> & { stationId: string };

/**
 * The form reads its start values once, so the station has to be there before it mounts. The
 * detail screen has just loaded it, so it normally comes from the cache. If it cannot be loaded,
 * the user can still record the refueling without it. A cached answer older than the stale time
 * (5 minutes) is used as it is while it reloads in the background: the form is not refilled,
 * the price is only a suggestion and the user can change it.
 */
export function PrefilledRefuelingForm({ stationId, ...formProps }: Props) {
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
