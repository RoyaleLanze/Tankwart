import { useTranslation } from "react-i18next";
import { Text } from "react-native-paper";

import { DetailRow } from "@/components/DetailRow";
import { DetailSection } from "@/components/DetailSection";
import { DetourNote } from "@/components/DetourNote";
import type { DetailCosts } from "@/features/stations/logic/detailCosts";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import { formatEuro, formatLiters, formatLitersSpoken } from "@/lib/format";

type Props = { costs: DetailCosts };

/**
 * What a refill at this station costs: Tanken, Anfahrt (only if the detour is counted) and
 * Gesamt, for the share of the tank and the fuel of the list (ADR 0022). If the detour is left
 * out, a note says so and why. Amounts and words carry the meaning, no color.
 */
export function StationCosts({ costs }: Props) {
  const { t } = useTranslation();
  const { detour, detourMl } = costs;

  return (
    <DetailSection
      title={t("stationDetail.costs.title", { fuel: FUEL_TYPE_LABELS[costs.fuelType] })}
    >
      <DetailRow
        label={t("stationDetail.costs.refill", { volume: formatLiters(costs.volumeMl) })}
        spokenLabel={t("stationDetail.costs.refill", {
          volume: formatLitersSpoken(costs.volumeMl),
        })}
        value={formatEuro(costs.refillCents)}
      />
      {detourMl !== null && (
        <DetailRow
          label={t("stationDetail.costs.detour", { volume: formatLiters(detourMl) })}
          spokenLabel={t("stationDetail.costs.detour", { volume: formatLitersSpoken(detourMl) })}
          value={formatEuro(costs.detourCents)}
        />
      )}
      <DetailRow
        label={t("stationDetail.costs.total")}
        value={<Text variant="titleMedium">{formatEuro(costs.totalCents)}</Text>}
        valueLabel={formatEuro(costs.totalCents)}
      />
      {detour !== "included" && <DetourNote reason={detour} />}
    </DetailSection>
  );
}
