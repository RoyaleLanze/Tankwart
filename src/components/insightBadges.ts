import type { useTranslation } from "react-i18next";

import type { BadgeTone } from "@/components/StatusBadge";
import type {
  ConsumptionInsight,
  ConsumptionTrend,
} from "@/features/refuelings/logic/consumptionTrend";

export type Badge = { icon: string; label: string; tone: BadgeTone };

/** The tones a consumption trend can have; "accent" is for highlights like the best value. */
export type TrendTone = Exclude<BadgeTone, "accent">;

export type Translate = ReturnType<typeof useTranslation>["t"];

/**
 * Icon and tone of a trend (design-system.md → Badge). Lower consumption is better, so "better"
 * points down. The text says it, the arrow and color only support it.
 */
export const TREND_STYLE: Record<ConsumptionTrend, { icon: string; tone: TrendTone }> = {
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
function bestBadge(insight: ConsumptionInsight | undefined, t: Translate): Badge | null {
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
