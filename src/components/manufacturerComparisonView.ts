import type { ManufacturerComparison } from "@/features/stats/logic/manufacturerComparison";
import { formatConsumption, formatConsumptionSpoken } from "@/lib/format";

import type { Translate } from "./insightBadges";

export type ManufacturerComparisonView = {
  icon: string;
  /** The difference as consumption, e.g. "0,6 L/100 km"; null when the average matches. */
  amount: string | null;
  /** Short second line, e.g. "über Hersteller". */
  label: string;
  /** The whole sentence with units written out, e.g. "0,6 Liter pro 100 Kilometer über Herstellerangabe". */
  spokenText: string;
};

/** Icon and texts of the comparison; the icon only supports what the texts already say. */
export function manufacturerComparisonView(
  comparison: ManufacturerComparison,
  t: Translate,
): ManufacturerComparisonView {
  const { kind, differenceMl } = comparison;
  const amount = formatConsumption(differenceMl);
  const spokenAmount = formatConsumptionSpoken(differenceMl);
  switch (kind) {
    case "above":
      return {
        icon: "arrow-up",
        amount,
        label: t("home.aboveManufacturer"),
        spokenText: t("home.aboveManufacturerSpoken", { amount: spokenAmount }),
      };
    case "below":
      return {
        icon: "arrow-down",
        amount,
        label: t("home.belowManufacturer"),
        spokenText: t("home.belowManufacturerSpoken", { amount: spokenAmount }),
      };
    case "equal":
      return {
        icon: "equal",
        amount: null,
        label: t("home.equalManufacturer"),
        spokenText: t("home.equalManufacturerSpoken"),
      };
  }
}
