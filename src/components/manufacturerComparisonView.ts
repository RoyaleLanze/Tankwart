import type { ManufacturerComparison } from "@/features/stats/logic/manufacturerComparison";
import { formatLiters, formatLitersSpoken, toSpokenText } from "@/lib/format";

import type { Translate } from "./insightBadges";

export type ManufacturerComparisonView = {
  icon: string;
  text: string;
  /** Same sentence with "Liter" written out, because TalkBack reads a lone "L" as a letter. */
  spokenText: string;
};

const ICONS: Record<ManufacturerComparison["kind"], string> = {
  above: "arrow-up",
  below: "arrow-down",
  equal: "equal",
};

/** Icon and sentence of the comparison; the icon only supports what the text already says. */
export function manufacturerComparisonView(
  comparison: ManufacturerComparison,
  t: Translate,
): ManufacturerComparisonView {
  const { kind, differenceMl } = comparison;
  const icon = ICONS[kind];
  const text = (amount: string) => {
    switch (kind) {
      case "above":
        return t("home.aboveManufacturer", { amount });
      case "below":
        return t("home.belowManufacturer", { amount });
      case "equal":
        return t("home.equalManufacturer");
    }
  };
  return {
    icon,
    text: text(formatLiters(differenceMl)),
    spokenText: toSpokenText(text(formatLitersSpoken(differenceMl))),
  };
}
