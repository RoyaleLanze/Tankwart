import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Card, Text, TouchableRipple } from "react-native-paper";

import { OpenBadge } from "@/components/OpenBadge";
import { PriceGapLine } from "@/components/PriceGapLine";
import { PriceTagText } from "@/components/PriceTag";
import { SavingsLine } from "@/components/SavingsLine";
import { StatusBadge } from "@/components/StatusBadge";
import { cheapestBadgeText } from "@/features/stations/messages";
import { stationCardLabel } from "@/features/stations/stationCardLabel";
import { formatStationAddress } from "@/features/stations/logic/stationAddress";
import type { StationHighlight } from "@/features/stations/logic/stationHighlight";
import type { FuelType, Station } from "@/features/stations/types";
import { STATION_CARD_STACK_SCALE, useIsFontScaleFrom } from "@/lib/fontScale";
import { formatDistance, joinDetails } from "@/lib/format";
import { radius, spacing, useAppTheme } from "@/lib/theme";

const CHEAPEST_BORDER_WIDTH = 2;
// The ripple lies inside the card border, so it is clipped at the inner edge of the border.
const RIPPLE_RADIUS = radius("radius-lg") - CHEAPEST_BORDER_WIDTH;

type Props = {
  station: Station;
  /** The card shows only the price of this fuel; the station record carries all three. */
  fuelType: FuelType;
  /** Set on the cheapest open station of the list (M10): label, and savings if there are any. */
  cheapest?: Pick<StationHighlight, "savings" | "detour">;
  /**
   * Tenths of a cent this station is dearer than the cheapest open one; undefined: nothing to
   * show. Ignored on the highlighted card: its label and savings already say why it is the pick.
   */
  priceGap?: number;
  /** Opens the station detail. Without it the card is not pressable. */
  onPress?: () => void;
};

/** One station of the list (mockup 7.8): name, address · distance, price and open state. */
export function StationCard({ station, fuelType, cheapest, priceGap, onPress }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const price = station.pricesTenthCents[fuelType];
  const gap = cheapest ? undefined : priceGap;
  const distance = formatDistance(station.distanceMeters);
  const address = formatStationAddress(station);
  const details = joinDetails([address, distance]);
  // At a large system font the price column squeezes the texts to a few characters per line,
  // so price and open badge move under the texts and the texts keep the full width.
  const stacked = useIsFontScaleFrom(STATION_CARD_STACK_SCALE);

  // The label sits on the focusable element itself: Paper's Card would put it on a wrapper TalkBack does not focus.
  const label = stationCardLabel({ station, fuelType, cheapest, priceGap: gap });

  const content = (
    <Card.Content style={styles.content}>
      {/* Above the row, not in the text column: the price lines up with the name on every card. */}
      {cheapest && (
        <View style={styles.badge}>
          <StatusBadge icon="star" label={cheapestBadgeText(cheapest.detour)} tone="accent" />
        </View>
      )}
      <View style={[styles.row, stacked && styles.rowStacked]} testID="station-card-row">
        <View style={styles.texts}>
          <Text variant="titleMedium">{station.name}</Text>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {details}
          </Text>
        </View>
        {/* Price and open state share the right column: the left one keeps the full width for the address. */}
        <View style={[styles.priceColumn, stacked && styles.priceColumnStacked]}>
          {price === null ? (
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              {t("stationCard.noPrice")}
            </Text>
          ) : (
            <PriceTagText pricePerLiterTenthCents={price} />
          )}
          <OpenBadge isOpen={station.isOpen} />
        </View>
      </View>
      {gap !== undefined && <PriceGapLine gapTenthCents={gap} />}
      {cheapest?.savings && <SavingsLine savings={cheapest.savings} detour={cheapest.detour} />}
    </Card.Content>
  );

  return (
    // The border stresses the cheapest card; badge and spoken label carry the meaning, not the color.
    <Card
      mode="elevated"
      testID="station-card"
      // Every card has the border width, so content lines up; only the cheapest one shows it.
      style={[styles.card, { borderColor: cheapest ? colors.primary : "transparent" }]}
    >
      {onPress ? (
        // The ripple is the background of the TouchableRipple: its own overflow does not clip it,
        // a parent view does. Without this wrapper the ripple pokes out of the rounded corners.
        <View style={styles.rippleClip} testID="station-card-ripple-clip">
          <TouchableRipple
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={t("stationCard.hint")}
          >
            {content}
          </TouchableRipple>
        </View>
      ) : (
        // A TouchableRipple without onPress is disabled, and TalkBack announces that.
        <View accessible accessibilityRole="text" accessibilityLabel={label}>
          {content}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius("radius-lg"), borderWidth: CHEAPEST_BORDER_WIDTH },
  rippleClip: { borderRadius: RIPPLE_RADIUS, overflow: "hidden" },
  badge: { alignItems: "flex-start" },
  content: { gap: spacing("space-3"), paddingVertical: spacing("space-4") },
  row: { flexDirection: "row", alignItems: "flex-start", gap: spacing("space-3") },
  texts: { flex: 1, gap: spacing("space-1") },
  rowStacked: { flexDirection: "column", alignItems: "stretch" },
  priceColumn: { alignItems: "flex-end", gap: spacing("space-1") },
  priceColumnStacked: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing("space-3"),
  },
});
