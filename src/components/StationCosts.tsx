import { useTranslation } from "react-i18next";
import { Divider, Text } from "react-native-paper";

import { DetailRow } from "@/components/DetailRow";
import { DetailSection } from "@/components/DetailSection";
import { DetourNote } from "@/components/DetourNote";
import { StationCostsUnavailable } from "@/components/StationCostsUnavailable";
import type { CostsResult } from "@/features/stations/logic/detailCosts";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import {
  formatDistance,
  formatDistanceSpoken,
  formatEuro,
  formatEuroSpoken,
  formatLiters,
  formatLitersSpoken,
} from "@/lib/format";
import { typeStyle } from "@/lib/theme";

const TOTAL_STYLE = typeStyle("value-md");

type Props = { result: CostsResult };

/**
 * What a refill at this station costs: Tanken, Anfahrt (only if the detour is counted) and
 * Gesamt, for the share of the tank and the fuel of the list (ADR 0022). If the detour is left
 * out, a note says so and why; if there is nothing to calculate, a note says that instead of
 * hiding the block. Amounts and words carry the meaning, no color.
 */
export function StationCosts({ result }: Props) {
  const { t } = useTranslation();
  if (result.status === "unavailable") {
    return <StationCostsUnavailable reason={result.reason} fuelType={result.fuelType} />;
  }
  const { costs, tankSharePercent } = result;
  const { detour, detourMeters } = costs;

  return (
    <DetailSection
      title={t("stationDetail.costs.title", {
        fuel: FUEL_TYPE_LABELS[costs.fuelType],
        share: tankSharePercent,
      })}
    >
      <DetailRow
        label={t("stationDetail.costs.refill", { volume: formatLiters(costs.volumeMl) })}
        spokenLabel={t("stationDetail.costs.refill", {
          volume: formatLitersSpoken(costs.volumeMl),
        })}
        value={formatEuro(costs.refillCents)}
        valueLabel={formatEuroSpoken(costs.refillCents)}
      />
      {detourMeters !== null && (
        <DetailRow
          label={t("stationDetail.costs.detour", { distance: formatDistance(detourMeters) })}
          spokenLabel={t("stationDetail.costs.detourSpoken", {
            distance: formatDistanceSpoken(detourMeters),
          })}
          value={formatEuro(costs.detourCents)}
          valueLabel={formatEuroSpoken(costs.detourCents)}
        />
      )}
      <Divider />
      <DetailRow
        label={t("stationDetail.costs.total")}
        value={<Text style={TOTAL_STYLE}>{formatEuro(costs.totalCents)}</Text>}
        valueLabel={formatEuroSpoken(costs.totalCents)}
      />
      {detour !== "included" && <DetourNote reason={detour} />}
    </DetailSection>
  );
}
