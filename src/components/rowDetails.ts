import { TREND_STYLE, type Translate, trendLabel } from "@/components/insightBadges";
import type { BadgeTone } from "@/components/StatusBadge";
import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import { formatConsumption, formatConsumptionSpoken } from "@/lib/format";

/** The consumption part of a history row's second line, e.g. "↓ 6,1 L/100 km". */
export type ConsumptionDetail = {
  text: string;
  /** Material Community icon name: trend arrow, or a neutral icon without a trend. */
  icon: string;
  tone: BadgeTone;
  isBest: boolean;
};

/** What the second line of a history row says besides liters and price per liter. */
export type RowDetails = {
  isPartial: boolean;
  isBargain: boolean;
  consumption: ConsumptionDetail | null;
  /** The same in words for the row's one spoken label, because the icons are decorative. */
  spoken: string[];
};

function consumptionDetail(
  consumption: RefuelingConsumption | undefined,
  insight: ConsumptionInsight | undefined,
  t: Translate,
): ConsumptionDetail | null {
  switch (consumption?.kind) {
    case "interval":
      return {
        ...(insight ? TREND_STYLE[insight.trend] : { icon: "speedometer", tone: "neutral" }),
        text: formatConsumption(consumption.mlPer100Km),
        isBest: insight?.isBest ?? false,
      };
    case "notCounted":
      return {
        icon: "minus-circle-outline",
        tone: "neutral",
        text: t("history.notCounted"),
        isBest: false,
      };
    default:
      return null;
  }
}

/** The consumption in words: the trend arrow is only an icon, so the trend is spoken as text. */
function spokenConsumption(
  consumption: RefuelingConsumption | undefined,
  insight: ConsumptionInsight | undefined,
  detail: ConsumptionDetail | null,
  t: Translate,
): (string | null)[] {
  if (consumption?.kind !== "interval") return [detail?.text ?? null];
  return [
    formatConsumptionSpoken(consumption.mlPer100Km),
    insight ? trendLabel(insight.trend, t) : null,
    insight?.isBest ? t("history.best") : null,
  ];
}

/** The second line of a history row: partial and bargain as icons, consumption with its trend. */
export function rowDetails(
  consumption: RefuelingConsumption | undefined,
  insight: ConsumptionInsight | undefined,
  isBargain: boolean,
  t: Translate,
): RowDetails {
  const isPartial = consumption?.kind === "partial";
  const detail = consumptionDetail(consumption, insight, t);
  const spoken = [
    isPartial ? t("history.partial") : null,
    ...spokenConsumption(consumption, insight, detail, t),
    isBargain ? t("history.bargain") : null,
  ].filter((part) => part !== null);
  return { isPartial, isBargain, consumption: detail, spoken };
}
