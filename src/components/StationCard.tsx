import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Card, Text, TouchableRipple } from "react-native-paper";

import { OpenBadge } from "@/components/OpenBadge";
import { PriceGapLine } from "@/components/PriceGapLine";
import { PriceTag } from "@/components/PriceTag";
import { SavingsLine } from "@/components/SavingsLine";
import { StatusBadge } from "@/components/StatusBadge";
import { priceGapSpoken } from "@/features/stations/messages";
import { formatStationAddress } from "@/features/stations/logic/stationAddress";
import type { StationHighlight } from "@/features/stations/logic/stationHighlight";
import type { FuelType, Station } from "@/features/stations/types";
import { STATION_CARD_STACK_SCALE, useIsFontScaleFrom } from "@/lib/fontScale";
import {
  formatDistance,
  formatEuro,
  formatPricePerLiterSpoken,
  joinDetails,
  joinSpoken,
} from "@/lib/format";
import { radius, spacing, useAppTheme } from "@/lib/theme";

const CHEAPEST_BORDER_WIDTH = 2;
// The ripple lies inside the card border, so it is clipped at the inner edge of the border.
const RIPPLE_RADIUS = radius("radius-lg") - CHEAPEST_BORDER_WIDTH;
const SPOKEN_SAVINGS_KEYS = {
  included: "stationCard.savingsSpoken",
  unknown: "stationCard.savingsUnknownDetourSpoken",
  off: "stationCard.savingsDetourOffSpoken",
} as const;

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

  // One label for the whole card, so TalkBack does not read its parts one by one. It sits on the
  // focusable element itself: Paper's Card would put it on a wrapper TalkBack does not focus.
  const baseLabel = t("stationCard.label", {
    name: station.name,
    place: joinSpoken([address, distance]),
    price: price === null ? t("stationCard.noPriceSpoken") : formatPricePerLiterSpoken(price),
    state: station.isOpen ? t("stationCard.open") : t("stationCard.closed"),
  });
  // "Cheapest station" comes first, so TalkBack users hear at once what is special; the savings close the label.
  const detourIncluded = cheapest?.detour === "included";
  const label = joinSpoken([
    cheapest &&
      t(detourIncluded ? "stationCard.cheapestDetourSpoken" : "stationCard.cheapestSpoken"),
    baseLabel,
    gap !== undefined && priceGapSpoken(gap),
    cheapest?.savings && spokenSavings(cheapest.savings, cheapest.detour, t),
  ]);

  const content = (
    <Card.Content style={styles.content}>
      <View style={[styles.row, stacked && styles.rowStacked]} testID="station-card-row">
        <View style={styles.texts}>
          {cheapest && (
            <StatusBadge
              icon="star"
              label={t(detourIncluded ? "stationCard.cheapestDetour" : "stationCard.cheapest")}
              tone="accent"
            />
          )}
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
            <PriceTag pricePerLiterTenthCents={price} />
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

/** The savings line as a screen reader says it; it is part of the one label of the card. */
function spokenSavings(
  savings: NonNullable<StationHighlight["savings"]>,
  detour: StationHighlight["detour"],
  t: TFunction,
): string {
  return t(SPOKEN_SAVINGS_KEYS[detour], {
    amount: formatEuro(savings.cents),
    name: savings.reference.name,
    distance: formatDistance(savings.reference.distanceMeters),
  });
}

const styles = StyleSheet.create({
  card: { borderRadius: radius("radius-lg"), borderWidth: CHEAPEST_BORDER_WIDTH },
  rippleClip: { borderRadius: RIPPLE_RADIUS, overflow: "hidden" },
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
