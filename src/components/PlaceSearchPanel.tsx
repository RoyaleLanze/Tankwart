import type { ComponentRef, RefObject } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, StyleSheet, View, type TextInput as NativeTextInput } from "react-native";
import { Text, TextInput } from "react-native-paper";

import { HelperText } from "@/components/HelperText";
import { MIN_PLACE_QUERY_LENGTH } from "@/features/stations/logic/placeQuery";
import type { PlaceSearchModel } from "@/features/stations/types";
import { useIsStationsHeaderStacked } from "@/lib/fontScale";
import type { ViewRef } from "@/lib/useFocusAfterCancel";
import { ICON_BUTTON_TOUCH, spacing, TEXT_FIELD_STYLE, useAppTheme } from "@/lib/theme";

import { WrappingButton } from "./WrappingButton";

/** Handle of the place field, so the screen can put the cursor there (error "outside Germany"). */
export type PlaceFieldRef = RefObject<ComponentRef<typeof NativeTextInput> | null>;

type Props = {
  placeSearch: PlaceSearchModel;
  fieldRef: PlaceFieldRef;
  /** Native view around the field: the target of the screen reader focus (see useFocusAfterCancel). */
  a11yTargetRef: ViewRef;
};

/**
 * "Ort oder PLZ" above every state of the stations screen, so a search without the device
 * location is always one step away (M9, M15). Searches on submit, never while typing. Shows the
 * place the list is for with the way back to the device (the place data credit is shown
 * next to the places it is used for, see PlaceChoices and StationsList).
 */
export function PlaceSearchPanel({ placeSearch, fieldRef, a11yTargetRef }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { problem, originLabel, choices } = placeSearch;
  const label = t("stations.place.label");
  const stacked = useIsStationsHeaderStacked();

  return (
    <View style={[styles.panel, { backgroundColor: colors.background }]}>
      <View ref={a11yTargetRef} collapsable={false}>
        <TextInput
          ref={fieldRef}
          mode="outlined"
          style={TEXT_FIELD_STYLE}
          label={label}
          accessibilityLabel={label}
          value={placeSearch.query}
          onChangeText={placeSearch.onQueryChange}
          onSubmitEditing={placeSearch.onSubmit}
          returnKeyType="search"
          autoCapitalize="words"
          autoCorrect={false}
          selectTextOnFocus
          error={problem !== null}
          right={
            <TextInput.Icon
              icon="magnify"
              onPress={() => {
                Keyboard.dismiss();
                placeSearch.onSubmit();
              }}
              style={ICON_BUTTON_TOUCH}
              accessibilityLabel={t("stations.place.search")}
            />
          }
        />
      </View>
      {problem && (
        <HelperText type="error" accessibilityLiveRegion="polite">
          {t(`stations.place.problem.${problem}`, { min: MIN_PLACE_QUERY_LENGTH })}
        </HelperText>
      )}
      {originLabel && !choices && (
        <View style={stacked ? styles.originStacked : styles.origin}>
          <Text
            variant="bodyMedium"
            numberOfLines={stacked ? undefined : 2}
            accessibilityLiveRegion="polite"
            style={stacked ? undefined : styles.originText}
          >
            {t("stations.place.origin", { place: originLabel })}
          </Text>
          <WrappingButton
            mode="text"
            icon="crosshairs-gps"
            label={t("stations.useLocation")}
            onPress={placeSearch.onUseDevice}
          />
        </View>
      )}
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
  origin: { flexDirection: "row", alignItems: "center", gap: spacing("space-2") },
  // At a large system font the text next to the button would get a few words wide.
  originStacked: { alignItems: "flex-start", gap: spacing("space-1") },
  originText: { flex: 1 },
});
