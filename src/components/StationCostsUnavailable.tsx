import { useTranslation } from "react-i18next";
import { Text } from "react-native-paper";

import { DetailSection } from "@/components/DetailSection";
import type { CostsUnavailableReason } from "@/features/stations/logic/detailCosts";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import type { FuelType } from "@/features/vehicles/types";
import type { TextKey } from "@/lib/i18n";
import { useAppTheme } from "@/lib/theme";

type Props = {
  reason: CostsUnavailableReason;
  /** Named in the "fuelNotOffered" text; the other texts have no placeholder. */
  fuelType: FuelType | null;
};

// `as const` keeps the literal keys, so `t` can check the placeholder against them.
const REASON_KEYS = {
  noRoute: "stationDetail.costs.unavailable.noRoute",
  noVehicle: "stationDetail.costs.unavailable.noVehicle",
  fuelNotOffered: "stationDetail.costs.unavailable.fuelNotOffered",
} as const satisfies Record<CostsUnavailableReason, TextKey>;

/** The cost block without numbers: a note says why there is nothing to calculate instead of hiding it. */
export function StationCostsUnavailable({ reason, fuelType }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const fuel = fuelType ? FUEL_TYPE_LABELS[fuelType] : "";
  return (
    <DetailSection title={t("stationDetail.costs.titleGeneric")}>
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
        {t(REASON_KEYS[reason], { fuel })}
      </Text>
    </DetailSection>
  );
}
