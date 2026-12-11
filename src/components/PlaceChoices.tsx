import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { Button, List, Text } from "react-native-paper";

import { RowIcon } from "@/components/RowIcon";
import { PLACE_SOURCE_TEXT } from "@/features/stations/messages";
import { MAX_PLACE_RESULTS, type PlaceResult } from "@/features/stations/logic/placeSearch";
import { sizes, spacing, useAppTheme } from "@/lib/theme";
import { useCloseOnBack } from "@/lib/useCloseOnBack";

// React Native: 0 lines means no limit. A place name is shown in full, however large the font.
const UNLIMITED_LINES = 0;

type Props = {
  places: readonly PlaceResult[];
  onChoose: (place: PlaceResult) => void;
  onCancel: () => void;
};

/** Several places match the input: the user picks one, the search around it starts (M9). */
export function PlaceChoices({ places, onChoose, onCancel }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  // Only mounted while the list is open: back closes it instead of leaving the tab.
  useCloseOnBack(true, onCancel);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text
        variant="titleMedium"
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        style={styles.title}
      >
        {t("stations.place.choose")}
      </Text>
      {places.map((place) => (
        <List.Item
          key={`${place.label}-${place.lat}-${place.lng}`}
          title={place.label}
          titleNumberOfLines={UNLIMITED_LINES}
          left={(props) => <RowIcon {...props} icon="map-marker-outline" />}
          onPress={() => onChoose(place)}
          accessibilityRole="button"
          style={styles.item}
        />
      ))}
      {/* A full list may be cut off. The text names postcode and place: a postcode alone can match more than five places, too. */}
      {places.length === MAX_PLACE_RESULTS && (
        <Text variant="bodyMedium" style={[styles.hint, { color: colors.onSurfaceVariant }]}>
          {t("stations.place.moreHint")}
        </Text>
      )}
      <Button mode="text" onPress={onCancel} contentStyle={styles.buttonContent}>
        {t("common.cancel")}
      </Button>
      <Text variant="bodySmall" style={[styles.credit, { color: colors.onSurfaceVariant }]}>
        {PLACE_SOURCE_TEXT}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: spacing("space-2") },
  title: { paddingHorizontal: spacing("space-4"), paddingVertical: spacing("space-2") },
  item: { minHeight: sizes("touch-min"), paddingHorizontal: spacing("space-2") },
  hint: { paddingHorizontal: spacing("space-4"), paddingVertical: spacing("space-2") },
  credit: { padding: spacing("space-4") },
  buttonContent: { minHeight: sizes("touch-min") },
});
