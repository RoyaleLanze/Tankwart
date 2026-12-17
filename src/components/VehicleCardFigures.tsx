import { useTranslation } from "react-i18next";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { Button, Text } from "react-native-paper";

import type { AverageFigure, VehicleFiguresState } from "@/features/vehicles/logic/vehicleFigures";
import {
  formatConsumption,
  formatConsumptionSpoken,
  formatKm,
  formatKmSpoken,
  toSpokenText,
} from "@/lib/format";
import { useIsLargeFont } from "@/lib/fontScale";
import { sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = { state: VehicleFiguresState; onRetry: () => void };

/**
 * Odometer and average consumption on a vehicle card (mockup 7.10). While the refuelings load
 * or fail, one line of secondary text takes the place of the values, so the list keeps working.
 */
export function VehicleCardFigures({ state, onRetry }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  // Side by side at a large system font the labels break inside words, so the figures stack then.
  const stacked = useIsLargeFont();
  const figureStyle = stacked ? undefined : styles.figureInRow;

  if (state.status === "ready") {
    const { odometerKm, average } = state.figures;
    return (
      <View style={stacked ? styles.column : styles.row}>
        <Figure
          style={figureStyle}
          label={t("vehicles.figures.odometer")}
          spokenValue={formatKmSpoken(odometerKm)}
        >
          <Value text={formatKm(odometerKm)} />
        </Figure>
        <Figure
          style={figureStyle}
          label={t("vehicles.figures.average")}
          spokenLabel={t("vehicles.figures.averageSpokenLabel")}
          spokenValue={
            average.kind === "value"
              ? formatConsumptionSpoken(average.mlPer100Km)
              : averageHint(average)
          }
        >
          {average.kind === "value" ? (
            <Value text={formatConsumption(average.mlPer100Km)} />
          ) : (
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {averageHint(average)}
            </Text>
          )}
        </Figure>
      </View>
    );
  }

  if (state.status === "loading") {
    return (
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        {t("vehicles.figures.loading")}
      </Text>
    );
  }

  return (
    <View style={styles.errorRow}>
      <Text variant="bodySmall" style={[styles.errorText, { color: colors.onSurfaceVariant }]}>
        {t("vehicles.figures.error")}
      </Text>
      <Button mode="text" onPress={onRetry} contentStyle={styles.retryContent}>
        {t("common.retry")}
      </Button>
    </View>
  );

  function averageHint(reason: Exclude<AverageFigure, { kind: "value" }>): string {
    return reason.kind === "tooFewFullRefuelings"
      ? t("vehicles.figures.tooFewFullRefuelings")
      : t("vehicles.figures.noCountedInterval");
  }
}

function Figure({
  label,
  spokenLabel = label,
  spokenValue,
  style,
  children,
}: {
  label: string;
  /** Spoken instead of the label where it is read badly (the "Ø" sign); default: the label. */
  spokenLabel?: string;
  /** The value or the reason there is none, as TalkBack should read it. */
  spokenValue: string;
  style: ViewStyle | undefined;
  children: React.ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <View
      style={style}
      accessible
      accessibilityLabel={toSpokenText(`${spokenLabel}: ${spokenValue}`)}
    >
      <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
        {label}
      </Text>
      {children}
    </View>
  );
}

// titleMedium is Manrope (title-md); tabular digits keep the columns of different cards aligned.
function Value({ text }: { text: string }) {
  const { colors } = useAppTheme();
  return (
    <Text variant="titleMedium" style={[styles.value, { color: colors.onSurface }]}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing("space-4"),
  },
  column: {
    gap: spacing("space-2"),
  },
  figureInRow: {
    flex: 1,
  },
  value: {
    fontVariant: ["tabular-nums"],
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  errorText: {
    flex: 1,
  },
  retryContent: {
    minHeight: sizes("touch-min"),
  },
});
