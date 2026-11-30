import { useTranslation } from "react-i18next";
import { SegmentedButtons } from "react-native-paper";

import { METRIC_LABEL_KEY, YEAR_METRICS } from "@/features/stats/formatMetric";
import type { YearMetric } from "@/features/stats/logic/yearStats";
import { translate } from "@/lib/i18n";
import { sizes } from "@/lib/theme";

type Props = { value: YearMetric; onChange: (metric: YearMetric) => void };

/** Switches the metric of the year chart: km, spending, average price, consumption (M12). */
export function MetricSwitch({ value, onChange }: Props) {
  const { t } = useTranslation();

  return (
    <SegmentedButtons
      value={value}
      onValueChange={(metric) => onChange(metric as YearMetric)}
      buttons={YEAR_METRICS.map((metric) => ({
        value: metric,
        label: translate(METRIC_LABEL_KEY[metric]),
        style: { minHeight: sizes("touch-min") },
      }))}
      aria-label={t("yearChart.metricGroup")}
    />
  );
}
