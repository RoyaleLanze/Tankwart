import { Text } from "react-native-paper";

import { priceGapText } from "@/features/stations/messages";
import { useAppTheme } from "@/lib/theme";

type Props = {
  /** How much dearer the station is than the cheapest open one, in tenths of a cent (> 0). */
  gapTenthCents: number;
};

/**
 * "+4 ct zum günstigsten geöffneten Preis": secondary text under the price row of a station card (#102).
 * The words carry the meaning, so it needs no color; the card's spoken label repeats it.
 */
export function PriceGapLine({ gapTenthCents }: Props) {
  const { colors } = useAppTheme();
  return (
    <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
      {priceGapText(gapTenthCents)}
    </Text>
  );
}
