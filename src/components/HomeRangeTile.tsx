import { useTranslation } from "react-i18next";

import { formatApproxKmParts, formatApproxKmSpoken } from "@/lib/format";

import { KpiTile } from "./KpiTile";
import { NoValueTile } from "./NoValueTile";

type Props = {
  /** Estimated range of a full tank, or null without an average consumption. */
  rangeKm: number | null;
};

/** "Reichweite voller Tank ca. 780 km": full-width tile below the key figures, marked as an estimate. */
export function HomeRangeTile({ rangeKm }: Props) {
  const { t } = useTranslation();
  const label = t("home.range");
  const spokenLabel = t("home.rangeSpokenLabel");

  if (rangeKm === null) {
    return <NoValueTile label={label} spokenLabel={spokenLabel} hint={t("common.tooFewData")} />;
  }
  return (
    <KpiTile
      label={label}
      spokenLabel={spokenLabel}
      {...formatApproxKmParts(rangeKm)}
      spokenValue={formatApproxKmSpoken(rangeKm)}
    />
  );
}
