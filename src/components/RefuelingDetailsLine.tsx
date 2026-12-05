import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Icon, Text } from "react-native-paper";
import { useTranslation } from "react-i18next";

import type { TrendTone } from "@/components/insightBadges";
import type { ConsumptionDetail, RowDetails } from "@/components/rowDetails";
import type { Refueling } from "@/features/refuelings/types";
import { DETAILS_DOT, formatLiters, formatPricePerLiterText } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

const DETAIL_ICON_SIZE = 16;
/** The icons follow the font size, but not beyond this, so a row stays calm at the largest font. */
const MAX_DETAIL_ICON_SIZE = 24;

type Props = { refueling: Refueling; details: RowDetails };

/**
 * Second line of a history row: "36,4 L · 1,688 €/L · Schnäppchen · ↓ 6,1 L/100 km". Partial
 * fill and bargain are short grey words, the trend is an arrow, the best value a trophy. The
 * row's spoken label says all of it, so the icons are decorative. At large fonts the parts
 * wrap, each keeping the dot behind it.
 */
export function RefuelingDetailsLine({ refueling, details }: Props) {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const grey = { color: colors.onSurfaceVariant };

  const { consumption, isBargain, isPartial } = details;

  return (
    <View style={styles.line}>
      <Part>
        <Text variant="bodyMedium" style={grey}>
          {formatLiters(refueling.volumeMl)}
        </Text>
        {isPartial && (
          <Text variant="bodyMedium" style={grey}>
            {t("history.partialShort")}
          </Text>
        )}
        <Dot />
      </Part>
      <Part>
        <Text variant="labelLarge" style={{ color: colors.price }}>
          {formatPricePerLiterText(refueling.pricePerLiterTenthCents)}
        </Text>
        {(isBargain || consumption) && <Dot />}
      </Part>
      {isBargain && (
        <Part>
          <Text variant="bodyMedium" style={grey}>
            {t("history.bargain")}
          </Text>
          {consumption && <Dot />}
        </Part>
      )}
      {consumption && (
        <Part>
          <ConsumptionPart detail={consumption} />
        </Part>
      )}
    </View>
  );
}

function ConsumptionPart({ detail }: { detail: ConsumptionDetail }) {
  const { colors } = useAppTheme();
  const trendColor: Record<TrendTone, string> = {
    success: colors.successStrong,
    warning: colors.warningStrong,
    neutral: colors.onSurfaceVariant,
  };

  return (
    <>
      <DetailIcon testID="trend-icon" source={detail.icon} color={trendColor[detail.tone]} />
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
        {detail.text}
      </Text>
      {detail.isBest && (
        <DetailIcon testID="best-icon" source="trophy" color={colors.onSurfaceVariant} />
      )}
    </>
  );
}

type DetailIconProps = { testID: string; source: string; color: string };

/** Small decorative icon that grows with the system font size, up to a maximum. */
function DetailIcon({ testID, source, color }: DetailIconProps) {
  const { fontScale } = useWindowDimensions();
  const size = Math.min(DETAIL_ICON_SIZE * fontScale, MAX_DETAIL_ICON_SIZE);
  return (
    <View testID={testID}>
      <Icon source={source} size={size} color={color} />
    </View>
  );
}

/** Keeps the dot together with the text before it when the line wraps. */
function Part({ children }: { children: ReactNode }) {
  return <View style={styles.part}>{children}</View>;
}

function Dot() {
  const { colors } = useAppTheme();
  return (
    <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
      {DETAILS_DOT}
    </Text>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: spacing("space-1"),
  },
  part: { flexDirection: "row", alignItems: "center", columnGap: spacing("space-1") },
});
