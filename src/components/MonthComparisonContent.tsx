import { ScrollView, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import type { MonthRole } from "@/features/stats/hooks/useMonthComparison";
import type { MonthComparison } from "@/features/stats/logic/monthComparison";
import type { MonthKey } from "@/features/stats/logic/period";
import { formatMonth } from "@/lib/format";
import { LIST_BOTTOM_PADDING, spacing } from "@/lib/theme";

import { ComparisonSavings } from "./ComparisonSavings";
import { MonthComparisonTable } from "./MonthComparisonTable";
import { MonthStepper } from "./MonthStepper";

type Props = {
  comparison: MonthComparison;
  months: Record<MonthRole, MonthKey>;
  canMoveLater: Record<MonthRole, boolean>;
  onMoveMonth: (role: MonthRole, offset: number) => void;
};

// formatMonth takes any day of the month.
const monthName = (month: MonthKey) => formatMonth(`${month}-01`);

/** The two month pickers, the savings and the table of differences (M13). */
export function MonthComparisonContent({ comparison, months, canMoveLater, onMoveMonth }: Props) {
  const { t } = useTranslation();
  const baseMonth = monthName(months.base);
  const currentMonth = monthName(months.current);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <MonthStepper
        label={t("comparison.baseMonth")}
        month={baseMonth}
        canMoveLater={canMoveLater.base}
        onMove={(offset) => onMoveMonth("base", offset)}
      />
      <MonthStepper
        label={t("comparison.currentMonth")}
        month={currentMonth}
        canMoveLater={canMoveLater.current}
        onMove={(offset) => onMoveMonth("current", offset)}
      />
      <ComparisonSavings
        savingsCents={comparison.savingsCents}
        baseMonth={baseMonth}
        currentMonth={currentMonth}
      />
      <MonthComparisonTable
        comparison={comparison}
        baseMonth={baseMonth}
        currentMonth={currentMonth}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing("space-3"),
    padding: spacing("space-4"),
    paddingBottom: LIST_BOTTOM_PADDING,
  },
});
