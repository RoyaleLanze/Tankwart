import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

import {
  METRIC_LABEL_KEY,
  METRIC_SPOKEN_LABEL_KEY,
  YEAR_METRICS,
} from "@/features/stats/formatMetric";
import type { YearMetric } from "@/features/stats/logic/yearStats";
import { METRIC_SWITCH_STACK_SCALE } from "@/lib/fontScale";
import { translate } from "@/lib/i18n";
import { spacing, typeStyle } from "@/lib/theme";

import { ChoiceSwitch } from "./ChoiceSwitch";

type Props = { value: YearMetric; onChange: (metric: YearMetric) => void };

/** Switches the metric of the year chart: km, spending, average price, consumption (M12). */
export function MetricSwitch({ value, onChange }: Props) {
  const { t } = useTranslation();

  return (
    <ChoiceSwitch
      value={value}
      options={YEAR_METRICS.map((metric) => {
        const spokenKey = METRIC_SPOKEN_LABEL_KEY[metric];
        return {
          value: metric,
          label: translate(METRIC_LABEL_KEY[metric]),
          spokenLabel: spokenKey && translate(spokenKey),
        };
      })}
      onChange={onChange}
      groupLabel={t("yearChart.metricGroup")}
      stackFromScale={METRIC_SWITCH_STACK_SCALE}
      segmentLabelStyle={styles.label}
    />
  );
}

const styles = StyleSheet.create({
  // "Ausgaben" and "Verbrauch" do not fit into a quarter of the width with Paper's 16 dp padding
  // per side, so the label is label-sm and may use 8 dp of that padding.
  label: { ...typeStyle("label-sm"), marginHorizontal: -spacing("space-2") },
});
