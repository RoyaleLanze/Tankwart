import { useTranslation } from "react-i18next";

import { DetailRow } from "@/components/DetailRow";
import { DetailSection } from "@/components/DetailSection";
import { PriceTag } from "@/components/PriceTag";
import type { FuelType } from "@/features/stations/logic/cheapestStation";
import type { StationDetail } from "@/features/stations/types";
import { FUEL_TYPES } from "@/features/vehicles/logic/vehicleSchema";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import { formatPricePerLiterSpoken } from "@/lib/format";

type Props = {
  prices: StationDetail["pricesTenthCents"];
  /** The fuel the list was sorted for; its row is marked. Null: no row is marked. */
  highlightFuel?: FuelType | null;
};

/** The prices of all three fuels; a fuel the station does not sell says so instead of showing 0. */
export function StationPrices({ prices, highlightFuel = null }: Props) {
  const { t } = useTranslation();
  return (
    <DetailSection title={t("stationDetail.prices")}>
      {FUEL_TYPES.map((fuelType) => {
        const price = prices[fuelType];
        const mark = fuelType === highlightFuel ? t("stationDetail.yourFuel") : undefined;
        return price === null ? (
          <DetailRow
            key={fuelType}
            label={FUEL_TYPE_LABELS[fuelType]}
            value={t("stationDetail.noPrice")}
            mark={mark}
          />
        ) : (
          <DetailRow
            key={fuelType}
            label={FUEL_TYPE_LABELS[fuelType]}
            value={<PriceTag size="md" pricePerLiterTenthCents={price} />}
            valueLabel={formatPricePerLiterSpoken(price)}
            mark={mark}
          />
        );
      })}
    </DetailSection>
  );
}
