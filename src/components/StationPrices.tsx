import { useTranslation } from "react-i18next";

import { DetailRow } from "@/components/DetailRow";
import { DetailSection } from "@/components/DetailSection";
import { PriceTag } from "@/components/PriceTag";
import type { StationDetail } from "@/features/stations/types";
import { FUEL_TYPES } from "@/features/vehicles/logic/vehicleSchema";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import { formatPricePerLiter } from "@/lib/format";

type Props = {
  prices: StationDetail["pricesTenthCents"];
};

/** The prices of all three fuels; a fuel the station does not sell says so instead of showing 0. */
export function StationPrices({ prices }: Props) {
  const { t } = useTranslation();
  return (
    <DetailSection title={t("stationDetail.prices")}>
      {FUEL_TYPES.map((fuelType) => {
        const price = prices[fuelType];
        return price === null ? (
          <DetailRow
            key={fuelType}
            label={FUEL_TYPE_LABELS[fuelType]}
            value={t("stationDetail.noPrice")}
          />
        ) : (
          <DetailRow
            key={fuelType}
            label={FUEL_TYPE_LABELS[fuelType]}
            value={<PriceTag size="md" pricePerLiterTenthCents={price} />}
            valueLabel={formatPricePerLiter(price).accessibilityLabel}
          />
        );
      })}
    </DetailSection>
  );
}
