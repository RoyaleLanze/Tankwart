import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import { OpenBadge } from "@/components/OpenBadge";
import { StationCosts } from "@/components/StationCosts";
import { StationOpeningHours } from "@/components/StationOpeningHours";
import { StationPrices } from "@/components/StationPrices";
import { StationRouteButton } from "@/components/StationRouteButton";
import { WrappingButton } from "@/components/WrappingButton";
import type { DetailCosts } from "@/features/stations/logic/detailCosts";
import { formatStationAddress } from "@/features/stations/logic/stationAddress";
import { PRICE_SOURCE_TEXT } from "@/features/stations/messages";
import type { StationDetail } from "@/features/stations/types";
import { formatFetchedAt, joinDetails } from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

type Props = {
  station: StationDetail;
  /** What a refill here costs; null if it cannot be calculated (see useStationCosts). */
  costs: DetailCosts | null;
  /** Opens the refueling form for this station. */
  onRefuel: () => void;
  /** The route to the station in a map app; `failed` if none could open it (#102). */
  route: { onPress: () => void; failed: boolean; onDismissFailure: () => void };
};

/**
 * All facts of one station (M11) in sections: who and where, prices, cost of a refill (#100),
 * opening times, source.
 * "Hier tanken" is the one main action, fixed at the bottom like the save button of a form, with
 * the route (#102) as the secondary action beside it.
 */
export function StationDetailContent({ station, costs, onRefuel, route }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const subtitle = joinDetails([station.brand, formatStationAddress(station)]);
  const noteStyle = [styles.note, { color: colors.onSurfaceVariant }];

  return (
    <SafeAreaView edges={["bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          {subtitle ? (
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              {subtitle}
            </Text>
          ) : null}
          <OpenBadge isOpen={station.isOpen} />
        </View>
        <StationPrices prices={station.pricesTenthCents} />
        {costs && <StationCosts costs={costs} />}
        <StationOpeningHours openingTimes={station.openingTimes} wholeDay={station.wholeDay} />
        <View>
          <Text variant="bodySmall" style={noteStyle}>
            {formatFetchedAt(station.fetchedAt)}
          </Text>
          <Text variant="bodySmall" style={noteStyle}>
            {PRICE_SOURCE_TEXT}
          </Text>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <StationRouteButton
          stationName={station.name}
          style={styles.footerButton}
          contentStyle={styles.footerButtonContent}
          {...route}
        />
        <WrappingButton
          mode="contained"
          label={t("stationDetail.refuelHere")}
          onPress={onRefuel}
          style={styles.footerButton}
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
  // Side by side, equally wide; the row stretches both to the height of the taller one.
  footer: { flexDirection: "row", gap: spacing("space-3"), padding: spacing("space-4") },
  footerButton: { flex: 1 },
  // Centers the label in the shorter button when the other one wraps onto more lines.
  footerButtonContent: { flexGrow: 1 },
  note: { paddingTop: spacing("space-1") },
});
