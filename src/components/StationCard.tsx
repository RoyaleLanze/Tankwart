import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Card, Text, TouchableRipple } from "react-native-paper";

import { OpenBadge } from "@/components/OpenBadge";
import { PriceTag } from "@/components/PriceTag";
import { SavingsLine } from "@/components/SavingsLine";
import { StatusBadge } from "@/components/StatusBadge";
import { formatStationAddress } from "@/features/stations/logic/stationAddress";
import type { StationHighlight } from "@/features/stations/logic/stationHighlight";
import type { FuelType, Station } from "@/features/stations/types";
import { formatDistance, formatEuro, formatPricePerLiter, joinDetails } from "@/lib/format";
import { radius, spacing, useAppTheme } from "@/lib/theme";

const SPOKEN_SEPARATOR = ", ";

type Props = {
  station: Station;
  /** The card shows only the price of this fuel; the station record carries all three. */
  fuelType: FuelType;
  /** Set on the cheapest open station of the list (M10): label, and savings if there are any. */
  cheapest?: Pick<StationHighlight, "savings">;
  /** Opens the station detail. Without it the card is not pressable. */
  onPress?: () => void;
};

/** One station of the list (mockup 7.8): name, address · distance, price and open state. */
export function StationCard({ station, fuelType, cheapest, onPress }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const price = station.pricesTenthCents[fuelType];
  const distance = formatDistance(station.distanceMeters);
  const address = formatStationAddress(station);
  const details = joinDetails([address, distance]);

  // One label for the whole card, so TalkBack does not read its parts one by one. It sits on the
  // focusable element itself: Paper's Card would put it on a wrapper TalkBack does not focus.
  const baseLabel = t("stationCard.label", {
    name: station.name,
    place: [address, distance].filter(Boolean).join(SPOKEN_SEPARATOR),
    price:
      price === null
        ? t("stationCard.noPriceSpoken")
        : formatPricePerLiter(price).accessibilityLabel,
    state: station.isOpen ? t("stationCard.open") : t("stationCard.closed"),
  });
  const label = [baseLabel, cheapest && spokenHighlight(cheapest, t)]
    .filter(Boolean)
    .join(SPOKEN_SEPARATOR);

  const content = (
    <Card.Content style={styles.content}>
      <View style={styles.row}>
        <View style={styles.texts}>
          {cheapest && (
            <StatusBadge icon="star-outline" label={t("stationCard.cheapest")} tone="accent" />
          )}
          <Text variant="titleMedium">{station.name}</Text>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {details}
          </Text>
        </View>
        {price === null ? (
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {t("stationCard.noPrice")}
          </Text>
        ) : (
          <PriceTag pricePerLiterTenthCents={price} />
        )}
      </View>
      <OpenBadge isOpen={station.isOpen} />
      {cheapest?.savings && <SavingsLine savings={cheapest.savings} />}
    </Card.Content>
  );

  return (
    <Card mode="elevated" style={styles.card}>
      {onPress ? (
        <TouchableRipple
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={t("stationCard.hint")}
        >
          {content}
        </TouchableRipple>
      ) : (
        // A TouchableRipple without onPress is disabled, and TalkBack announces that.
        <View accessible accessibilityRole="text" accessibilityLabel={label}>
          {content}
        </View>
      )}
    </Card>
  );
}

/** What a screen reader adds for the highlighted card; the badge and the savings line are part of the one label. */
function spokenHighlight(cheapest: Pick<StationHighlight, "savings">, t: TFunction): string {
  const { savings } = cheapest;
  if (!savings) return t("stationCard.cheapestSpoken");
  const spokenSavings = t("stationCard.savingsSpoken", {
    amount: formatEuro(savings.cents),
    name: savings.reference.name,
    distance: formatDistance(savings.reference.distanceMeters),
  });
  return [t("stationCard.cheapestSpoken"), spokenSavings].join(SPOKEN_SEPARATOR);
}

const styles = StyleSheet.create({
  card: { borderRadius: radius("radius-lg") },
  content: { gap: spacing("space-3"), paddingVertical: spacing("space-4") },
  row: { flexDirection: "row", alignItems: "flex-start", gap: spacing("space-3") },
  texts: { flex: 1, gap: spacing("space-1") },
});
