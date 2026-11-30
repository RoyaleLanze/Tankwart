import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Button, HelperText, Text, TextInput } from "react-native-paper";

import type { PlaceSearchModel } from "@/features/stations/types";
import { radius, sizes, spacing, useAppTheme } from "@/lib/theme";

type Props = { placeSearch: PlaceSearchModel };

/**
 * "Ort oder PLZ" above every state of the stations screen, so a search without the device
 * location is always one step away (M9, M15). Searches on submit, never while typing. Shows the
 * place the list is for with the way back to the device, and the credit of the place data.
 */
export function PlaceSearchPanel({ placeSearch }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { problem, originLabel } = placeSearch;
  const label = t("stations.place.label");

  return (
    <View style={[styles.panel, { backgroundColor: colors.background }]}>
      <TextInput
        mode="outlined"
        label={label}
        value={placeSearch.query}
        onChangeText={placeSearch.onQueryChange}
        onSubmitEditing={placeSearch.onSubmit}
        returnKeyType="search"
        autoCapitalize="words"
        autoCorrect={false}
        error={problem !== null}
        right={
          <TextInput.Icon
            icon="magnify"
            onPress={placeSearch.onSubmit}
            style={styles.searchIcon}
            accessibilityLabel={t("stations.place.search")}
          />
        }
      />
      {problem && (
        <HelperText type="error" accessibilityLiveRegion="polite">
          {t(`stations.place.problem.${problem}`)}
        </HelperText>
      )}
      {originLabel && (
        <View style={styles.origin}>
          <Text variant="bodyMedium" accessibilityLiveRegion="polite">
            {t("stations.place.origin", { place: originLabel })}
          </Text>
          <Button mode="text" onPress={placeSearch.onUseDevice} contentStyle={styles.buttonContent}>
            {t("stations.useLocation")}
          </Button>
        </View>
      )}
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        {t("stations.place.credit")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing("space-1"),
    paddingHorizontal: spacing("space-4"),
    paddingTop: spacing("space-3"),
    paddingBottom: spacing("space-2"),
  },
  // Paper's icon button is 40 dp and its hitSlop does not work on Android (see StationsListHeader).
  searchIcon: {
    margin: 0,
    width: sizes("touch-min"),
    height: sizes("touch-min"),
    borderRadius: radius("radius-full"),
  },
  origin: { alignItems: "flex-start" },
  buttonContent: { minHeight: sizes("touch-min") },
});
