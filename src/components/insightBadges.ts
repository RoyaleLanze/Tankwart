import type { useTranslation } from "react-i18next";

import type { BadgeTone } from "@/components/StatusBadge";
import type {
  ConsumptionInsight,
  ConsumptionTrend,
} from "@/features/refuelings/logic/consumptionTrend";

export type Badge = { icon: string; label: string; tone: BadgeTone };

type Translate = ReturnType<typeof useTranslation>["t"];

// Lower consumption is better, so "better" points down. The text says it, the arrow only supports it.
// The labels are functions so every key stays a literal that the compiler checks.
const TREND_BADGES: Record<
  ConsumptionTrend,
  { icon: string; tone: BadgeTone; label: (t: Translate) => string }
> = {
  better: { icon: "arrow-down", tone: "success", label: (t) => t("history.trendBetter") },
  worse: { icon: "arrow-up", tone: "warning", label: (t) => t("history.trendWorse") },
  equal: { icon: "equal", tone: "neutral", label: (t) => t("history.trendEqual") },
};

/** Trend against the vehicle average and the best-value badge; empty without an insight. */
export function insightBadges(insight: ConsumptionInsight | undefined, t: Translate): Badge[] {
  if (!insight) return [];
  const { icon, tone, label } = TREND_BADGES[insight.trend];
  const badges: Badge[] = [{ icon, tone, label: label(t) }];
  if (insight.isBest) {
    badges.push({ icon: "trophy-outline", label: t("history.best"), tone: "accent" });
  }
  return badges;
}
