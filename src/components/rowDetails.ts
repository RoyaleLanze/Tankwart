import {
  TREND_STYLE,
  type Translate,
  type TrendTone,
  trendLabel,
} from "@/components/insightBadges";
import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import { formatConsumption, formatConsumptionSpoken } from "@/lib/format";

/** The consumption part of a history row's second line, e.g. "↓ 6,1 L/100 km". */
export type ConsumptionDetail = {
  text: string;
  /** Material Community icon name: trend arrow, or a neutral icon without a trend. */
  icon: string;
  tone: TrendTone;
  isBest: boolean;
};

/** What the second line of a history row says besides liters and price per liter. */
export type RowDetails = {
  isPartial: boolean;
  isBargain: boolean;
  consumption: ConsumptionDetail | null;
  /** The same in words for the row's one spoken label, because the row is read as one label. */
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
function spokenInterval(
  mlPer100Km: number,
  insight: ConsumptionInsight | undefined,
  t: Translate,
): (string | null)[] {
  return [
    formatConsumptionSpoken(mlPer100Km),
    insight ? trendLabel(insight.trend, t) : null,
    insight?.isBest ? t("history.best") : null,
  ];
}

/** The second line of a history row: partial fill as a word, consumption with its trend; the bargain flag goes to the title line. */
export function rowDetails(
  consumption: RefuelingConsumption | undefined,
  insight: ConsumptionInsight | undefined,
  isBargain: boolean,
  t: Translate,
): RowDetails {
  const isPartial = consumption?.kind === "partial";
  const detail = consumptionDetail(consumption, insight, t);
  // Same order as on screen. The bargain is spoken right after the station name (see the row).
  const spoken = [
    isPartial ? t("history.partial") : null,
    ...(consumption?.kind === "interval"
      ? spokenInterval(consumption.mlPer100Km, insight, t)
      : [detail?.text ?? null]),
  ].filter((part) => part !== null);
  return { isPartial, isBargain, consumption: detail, spoken };
}
