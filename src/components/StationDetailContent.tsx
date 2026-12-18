import { useState } from "react";
import { useTranslation } from "react-i18next";
import { type LayoutChangeEvent, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import { OpenBadge } from "@/components/OpenBadge";
import { StationCosts } from "@/components/StationCosts";
import { StationOpeningHours } from "@/components/StationOpeningHours";
import { StationPrices } from "@/components/StationPrices";
import { StationRouteButton } from "@/components/StationRouteButton";
import { StationSpecialHours } from "@/components/StationSpecialHours";
import { WrappingButton } from "@/components/WrappingButton";
import type { FuelType } from "@/features/stations/logic/cheapestStation";
import type { CostsResult } from "@/features/stations/logic/detailCosts";
import { formatStationAddress } from "@/features/stations/logic/stationAddress";
import { PRICE_SOURCE_TEXT } from "@/features/stations/messages";
import type { StationDetail } from "@/features/stations/types";
import { STATION_FOOTER_STACK_SCALE, useIsFontScaleFrom } from "@/lib/fontScale";
import { formatFetchedAt, joinDetails, joinSpoken } from "@/lib/format";
import { ABOVE_FIXED_BUTTON_OFFSET, spacing, useAppTheme } from "@/lib/theme";

type Props = {
  station: StationDetail;
  /** What a refill here costs, or why it cannot be calculated (see useStationCosts); null while loading. */
  costs: CostsResult | null;
  /** The fuel the list was sorted for, if the detail was opened from it; its price is marked. */
  highlightFuel?: FuelType | null;
  /** Opens the refueling form for this station. */
  onRefuel: () => void;
  /** The route to the station in a map app; `failed` if none could open it (#102). */
  route: { onPress: () => void; failed: boolean; onDismissFailure: () => void };
};

/**
 * All facts of one station (M11) in sections: who and where, prices, cost of a refill (#100),
 * opening times, special times, source.
 * "Hier tanken" is the one main action, fixed at the bottom like the save button of a form, with
 * the route (#102) as the secondary action beside it. At a large system font the buttons stack,
 * "Hier tanken" on top, so no label breaks inside a word.
 */
export function StationDetailContent({ station, costs, highlightFuel, onRefuel, route }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const address = formatStationAddress(station);
  const subtitle = joinDetails([station.brand, address]);
  const noteStyle = [styles.note, { color: colors.onSurfaceVariant }];
  const stacked = useIsFontScaleFrom(STATION_FOOTER_STACK_SCALE);
  // The footer grows with wrapped labels or stacked buttons; a message must stay above it.
  const [footerHeight, setFooterHeight] = useState(ABOVE_FIXED_BUTTON_OFFSET);
  const onFooterLayout = (event: LayoutChangeEvent) =>
    setFooterHeight(event.nativeEvent.layout.height);

  return (
    <SafeAreaView edges={["bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          {subtitle ? (
            <Text
              variant="bodyMedium"
              style={{ color: colors.onSurfaceVariant }}
              // TalkBack would read the "·" as "Mittelpunkt".
              accessibilityLabel={joinSpoken([station.brand, address])}
            >
              {subtitle}
            </Text>
          ) : null}
          <OpenBadge isOpen={station.isOpen} />
        </View>
        <StationPrices prices={station.pricesTenthCents} highlightFuel={highlightFuel} />
        {costs && <StationCosts result={costs} />}
        <StationOpeningHours openingTimes={station.openingTimes} wholeDay={station.wholeDay} />
        <StationSpecialHours overrides={station.overrides} />
        <View>
          <Text variant="bodySmall" style={noteStyle}>
            {formatFetchedAt(station.fetchedAt)}
          </Text>
          <Text variant="bodySmall" style={noteStyle}>
            {PRICE_SOURCE_TEXT}
          </Text>
        </View>
      </ScrollView>
      <View
        onLayout={onFooterLayout}
        style={[styles.footer, stacked ? styles.footerStacked : styles.footerRow]}
      >
        {/* Without a known position there is nothing to navigate to: no button, not a broken one. */}
        {station.coordinates && (
          <StationRouteButton
            stationName={station.name}
            snackbarOffset={footerHeight}
            style={stacked ? undefined : styles.footerButtonInRow}
            contentStyle={styles.footerButtonContent}
            {...route}
          />
        )}
        <WrappingButton
          mode="contained"
          label={t("stationDetail.refuelHere")}
          onPress={onRefuel}
          style={stacked ? undefined : styles.footerButtonInRow}
          contentStyle={styles.footerButtonContent}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing("space-4"), gap: spacing("space-6") },
  header: { gap: spacing("space-2"), alignItems: "flex-start" },
  footer: { gap: spacing("space-3"), padding: spacing("space-4") },
  // Side by side, equally wide; the row stretches both to the height of the taller one.
  footerRow: { flexDirection: "row" },
  // Route comes first in the code, but "Hier tanken", the main action, belongs on top.
  footerStacked: { flexDirection: "column-reverse" },
  // Equal share of the row; in the stacked column each button keeps its own height.
  footerButtonInRow: { flex: 1 },
  // Centers the label in the shorter button when the other one wraps onto more lines.
  footerButtonContent: { flexGrow: 1 },
  note: { paddingTop: spacing("space-1") },
});
