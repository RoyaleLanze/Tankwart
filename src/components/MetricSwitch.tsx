import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { SegmentedButtons } from "react-native-paper";

import { isYearMetric, METRIC_LABEL_KEY, YEAR_METRICS } from "@/features/stats/formatMetric";
import type { YearMetric } from "@/features/stats/logic/yearStats";
import { translate } from "@/lib/i18n";
import { sizes, spacing, typeStyle } from "@/lib/theme";

type Props = { value: YearMetric; onChange: (metric: YearMetric) => void };

/** Switches the metric of the year chart: km, spending, average price, consumption (M12). */
export function MetricSwitch({ value, onChange }: Props) {
  const { t } = useTranslation();

  return (
    <SegmentedButtons
      value={value}
      onValueChange={(metric) => {
        if (isYearMetric(metric)) onChange(metric);
      }}
      buttons={YEAR_METRICS.map((metric) => ({
        value: metric,
        label: translate(METRIC_LABEL_KEY[metric]),
        style: styles.button,
        labelStyle: styles.label,
      }))}
      aria-label={t("yearChart.metricGroup")}
    />
  );
}

const styles = StyleSheet.create({
  button: { minHeight: sizes("touch-min") },
  // "Ausgaben" and "Verbrauch" do not fit into a quarter of the width with Paper's 16 dp padding
  // per side, so the label is label-sm and may use 8 dp of that padding.
  label: { ...typeStyle("label-sm"), marginHorizontal: -spacing("space-2") },
});
