import { useTranslation } from "react-i18next";

import type { ManufacturerComparison } from "@/features/stats/logic/manufacturerComparison";
import { formatConsumptionParts, formatConsumptionSpoken } from "@/lib/format";

import { KpiTile, type KpiTileProps } from "./KpiTile";
import { ManufacturerComparisonLine } from "./ManufacturerComparisonLine";
import { manufacturerComparisonView } from "./manufacturerComparisonView";
import { NoValueTile } from "./NoValueTile";

type Props = {
  /** 12-month average in ml per 100 km, or null with the reason in `noValueHint`. */
  consumption: number | null;
  noValueHint: string;
  /** The average against the manufacturer figure; null shows no annotation. */
  comparison: ManufacturerComparison | null;
  /** Layout and placement shared with the other tiles of the row. */
  tileProps: Pick<KpiTileProps, "layout" | "style">;
};

/** The consumption tile of the home screen: the average, or why there is none, and the manufacturer comparison. */
export function HomeConsumptionTile({ consumption, noValueHint, comparison, tileProps }: Props) {
  const { t } = useTranslation();
  const common = {
    ...tileProps,
    icon: "speedometer",
    label: t("home.consumption"),
    spokenLabel: t("home.consumptionSpokenLabel"),
  };

  if (consumption === null) return <NoValueTile {...common} hint={noValueHint} />;

  const view = comparison && manufacturerComparisonView(comparison, t);
  return (
    <KpiTile
      {...common}
      {...formatConsumptionParts(consumption)}
      spokenValue={formatConsumptionSpoken(consumption)}
      footer={view && <ManufacturerComparisonLine view={view} />}
      spokenFooter={view?.spokenText}
    />
  );
}
