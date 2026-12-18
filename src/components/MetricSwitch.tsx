import { useTranslation } from "react-i18next";

import {
  METRIC_LABEL_KEY,
  METRIC_SPOKEN_LABEL_KEY,
  YEAR_METRICS,
} from "@/features/stats/formatMetric";
import type { YearMetric } from "@/features/stats/logic/yearStats";
import { translate } from "@/lib/i18n";

import { ChoiceChips } from "./ChoiceChips";

type Props = { value: YearMetric; onChange: (metric: YearMetric) => void };

/** Switches the metric of the year chart: km, spending, average price, consumption (M12). */
export function MetricSwitch({ value, onChange }: Props) {
  const { t } = useTranslation();

  return (
    <ChoiceChips
      label={t("yearChart.metricGroup")}
      options={YEAR_METRICS.map((metric) => {
        const spokenKey = METRIC_SPOKEN_LABEL_KEY[metric];
        return {
          value: metric,
          label: translate(METRIC_LABEL_KEY[metric]),
          spokenLabel: spokenKey && translate(spokenKey),
        };
      })}
      value={value}
      onChange={onChange}
      reserveCheckSpace
    />
  );
}
