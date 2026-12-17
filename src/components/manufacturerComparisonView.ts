import type { ManufacturerComparison } from "@/features/stats/logic/manufacturerComparison";
import { formatConsumption, formatConsumptionSpoken } from "@/lib/format";

import type { Translate } from "./insightBadges";

export type ManufacturerComparisonView = {
  icon: string;
  /** The line as shown, e.g. "Ø-Verbrauch 0,6 L/100 km über Herstellerangabe". */
  text: string;
  /** The same sentence with units written out, e.g. "Durchschnittsverbrauch 0,6 Liter pro 100 Kilometer über Herstellerangabe". */
  spokenText: string;
};

const ICONS = { above: "arrow-up", below: "arrow-down", equal: "equal" } as const;

/** Icon and texts of the comparison; the icon only supports what the texts already say. */
export function manufacturerComparisonView(
  comparison: ManufacturerComparison,
  t: Translate,
): ManufacturerComparisonView {
  const { kind, differenceMl } = comparison;
  // Builds home.aboveManufacturer, home.belowManufacturer or home.equalManufacturer.
  const key = `home.${kind}Manufacturer` as const;
  return {
    icon: ICONS[kind],
    text: t(key, {
      subject: t("home.manufacturerSubject"),
      amount: formatConsumption(differenceMl),
    }),
    spokenText: t(key, {
      subject: t("home.manufacturerSubjectSpoken"),
      amount: formatConsumptionSpoken(differenceMl),
    }),
  };
}
