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
  /** Loads the same list again: the button for a searched place, where there is no relocating. */
  onReload: () => void;
};

/**
 * No station in the radius: widen it to the next step, or (at the biggest) locate again.
 * Around a searched place there is no "locate again", so "load again" takes its place:
 * pulling down must not be the only way to refresh (WCAG 2.5.1).
 */
export function NoStations({ radiusKm, approximate, onRadiusChange, onRelocate, onReload }: Props) {
  const { t } = useTranslation();
  const wider = nextRadius(radiusKm);
  const again = onRelocate
    ? { label: t("stations.relocate"), onPress: onRelocate }
    : { label: t("stations.reload"), onPress: onReload };
  const widen = wider && { label: t("stations.widenRadius"), onPress: () => onRadiusChange(wider) };
  const main = widen ?? again;
  return (
    <MessageScreen
      icon="gas-station-off-outline"
      message={t("stations.empty", { radius: radiusKm })}
      actionLabel={main.label}
      onAction={main.onPress}
      secondaryAction={widen ? again : undefined}
    >
      <RadiusChips radiusKm={radiusKm} onChange={onRadiusChange} />
      {approximate && <ApproximateLocationHint />}
    </MessageScreen>
  );
}
