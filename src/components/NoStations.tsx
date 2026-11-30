import { useTranslation } from "react-i18next";

import { ApproximateLocationHint } from "@/components/ApproximateLocationHint";
import { MessageScreen } from "@/components/MessageScreen";
import { RadiusChips } from "@/components/StationsFilters";
import { nextRadius, type RadiusKm } from "@/features/stations/logic/sortStations";

type Props = {
  radiusKm: RadiusKm;
  approximate: boolean;
  onRadiusChange: (radiusKm: RadiusKm) => void;
  /** Locating the device again; missing while the list is for a searched place. */
  onRelocate?: () => void;
};

/**
 * No station in the radius: widen it to the next step, or (at the biggest) locate again.
 * Around a searched place there is no "locate again": the way back is in the place panel.
 */
export function NoStations({ radiusKm, approximate, onRadiusChange, onRelocate }: Props) {
  const { t } = useTranslation();
  const wider = nextRadius(radiusKm);
  const relocate = onRelocate && { label: t("stations.relocate"), onPress: onRelocate };
  const widen = wider && { label: t("stations.widenRadius"), onPress: () => onRadiusChange(wider) };
  const main = widen ?? relocate;
  return (
    <MessageScreen
      icon="gas-station-off-outline"
      message={t("stations.empty", { radius: radiusKm })}
      actionLabel={main?.label}
      onAction={main?.onPress}
      secondaryAction={widen ? relocate : undefined}
    >
      <RadiusChips radiusKm={radiusKm} onChange={onRadiusChange} />
      {approximate && <ApproximateLocationHint />}
    </MessageScreen>
  );
}
