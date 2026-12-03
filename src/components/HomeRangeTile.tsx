import { useTranslation } from "react-i18next";

import { formatApproxKmParts, formatApproxKmSpoken } from "@/lib/format";

import { KpiTile } from "./KpiTile";
import { NoValueTile } from "./NoValueTile";

type Props = {
  /** Estimated range of a full tank, or null without an average consumption. */
  rangeKm: number | null;
  /** Why there is no range, shown without one (the same reason as the consumption tile). */
  noValueHint: string;
};

/** "Reichweite voller Tank ca. 780 km": full-width tile below the key figures, marked as an estimate. */
export function HomeRangeTile({ rangeKm, noValueHint }: Props) {
  const { t } = useTranslation();
  const label = t("home.range");
  const spokenLabel = t("home.rangeSpokenLabel");

  if (rangeKm === null) {
    return <NoValueTile label={label} spokenLabel={spokenLabel} hint={noValueHint} />;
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
