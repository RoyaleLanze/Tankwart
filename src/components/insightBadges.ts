import type { useTranslation } from "react-i18next";

import type { BadgeTone } from "@/components/StatusBadge";
import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type {
  ConsumptionInsight,
  ConsumptionTrend,
} from "@/features/refuelings/logic/consumptionTrend";
import { formatConsumption } from "@/lib/format";

export type Badge = { icon: string; label: string; tone: BadgeTone };

type Translate = ReturnType<typeof useTranslation>["t"];

/**
 * Icon and tone of a trend (design-system.md → Badge). Lower consumption is better, so "better"
 * points down. The text says it, the arrow and color only support it.
 */
export const TREND_STYLE: Record<ConsumptionTrend, { icon: string; tone: BadgeTone }> = {
  better: { icon: "arrow-down", tone: "success" },
  worse: { icon: "arrow-up", tone: "warning" },
  equal: { icon: "equal", tone: "neutral" },
};

/** The trend as text. Written as a switch so every key stays a literal that the compiler checks. */
export function trendLabel(trend: ConsumptionTrend, t: Translate): string {
  switch (trend) {
    case "better":
      return t("history.trendBetter");
    case "worse":
      return t("history.trendWorse");
    case "equal":
      return t("history.trendEqual");
  }
}

/** The "best consumption" badge, or null if the refueling is not the vehicle's best. */
export function bestBadge(insight: ConsumptionInsight | undefined, t: Translate): Badge | null {
  return insight?.isBest
    ? { icon: "trophy-outline", label: t("history.best"), tone: "accent" }
    : null;
}

/** Trend badge and best badge for the detail view; empty without an insight. */
export function insightBadges(insight: ConsumptionInsight | undefined, t: Translate): Badge[] {
  if (!insight) return [];
  const trend: Badge = { ...TREND_STYLE[insight.trend], label: trendLabel(insight.trend, t) };
  return [trend, bestBadge(insight, t)].filter((badge) => badge !== null);
}

/**
 * The consumption badge of a row, or null where there is nothing to say (first full refueling).
 * With an insight the value badge carries the trend as arrow and tone (design-system.md → Badge).
 */
export function consumptionBadge(
  consumption: RefuelingConsumption | undefined,
  insight: ConsumptionInsight | undefined,
  t: Translate,
): Badge | null {
  switch (consumption?.kind) {
    case "interval":
      return {
        ...(insight ? TREND_STYLE[insight.trend] : { icon: "speedometer", tone: "neutral" }),
        label: formatConsumption(consumption.mlPer100Km),
      };
    case "partial":
      return { icon: "circle-half-full", label: t("history.partial"), tone: "warning" };
    case "notCounted":
      return { icon: "minus-circle-outline", label: t("history.notCounted"), tone: "neutral" };
    default:
      return null;
  }
}

/** Rows stay calm: at most two badges. */
const MAX_BADGES = 2;

/** The badges of a history row. Priority = order: consumption > best value > bargain. */
export function rowBadges(
  consumption: RefuelingConsumption | undefined,
  insight: ConsumptionInsight | undefined,
  isBargain: boolean,
  t: Translate,
): Badge[] {
  const bargain: Badge | null = isBargain
    ? { icon: "tag-outline", label: t("history.bargain"), tone: "success" }
    : null;
  return [consumptionBadge(consumption, insight, t), bestBadge(insight, t), bargain]
    .filter((badge) => badge !== null)
    .slice(0, MAX_BADGES);
}
