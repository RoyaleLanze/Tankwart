import { useTranslation } from "react-i18next";

import { ApproximateLocationHint } from "@/components/ApproximateLocationHint";
import { MessageScreen } from "@/components/MessageScreen";
import { RadiusChips } from "@/components/StationsFilters";
import { nextRadius, type RadiusKm } from "@/features/stations/logic/sortStations";

type Props = {
  radiusKm: RadiusKm;
  approximate: boolean;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  onRelocate: () => void;
};

/** No station in the radius: widen it to the next step, or (at the biggest) locate again. */
export function NoStations({ radiusKm, approximate, onRadiusChange, onRelocate }: Props) {
  const { t } = useTranslation();
  const wider = nextRadius(radiusKm);
  const relocate = { label: t("stations.relocate"), onPress: onRelocate };
  return (
    <MessageScreen
      icon="gas-station-off-outline"
      message={t("stations.empty", { radius: radiusKm })}
      actionLabel={wider ? t("stations.widenRadius") : relocate.label}
      onAction={wider ? () => onRadiusChange(wider) : relocate.onPress}
      secondaryAction={wider ? relocate : undefined}
    >
      <RadiusChips radiusKm={radiusKm} onChange={onRadiusChange} />
      {approximate && <ApproximateLocationHint />}
    </MessageScreen>
  );
}
