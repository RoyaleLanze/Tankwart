import type { Control, UseFormSetFocus } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Keyboard, type LayoutChangeEvent, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, TextInput } from "react-native-paper";

import type { RefuelingFormValues } from "@/features/refuelings/logic/formValues";
import { refuelingErrorText } from "@/features/refuelings/messages";
import type {
  RecentStationsModel,
  RefuelingInput,
  StationSuggestionModel,
} from "@/features/refuelings/types";
import { sizes, useAppTheme } from "@/lib/theme";

import { FormSwitch } from "./FormSwitch";
import { FormTextField } from "./FormTextField";
import { RecentStationChips } from "./RecentStationChips";

type Props = {
  control: Control<RefuelingFormValues, unknown, RefuelingInput>;
  setFocus: UseFormSetFocus<RefuelingFormValues>;
  /** Adds the "Nächste Tankstelle" button to the station field; without it the field is plain text. */
  stationSuggestion?: StationSuggestionModel;
  /** Quick picks of the latest stations below the station field (adding only). */
  recentStations?: RecentStationsModel;
  /**
   * Layout of the station field with its hint or error text, for scrolling it into view. The
   * fragment must sit directly in the ScrollView content, since the position is measured relative to it.
   */
  onStationLayout?: (event: LayoutChangeEvent) => void;
  onStationFocusChange?: (isFocused: boolean) => void;
};

// Defined once: an inline arrow would be a new icon component on every render.
const renderLoadingIcon = () => <ActivityIndicator size="small" />;

/** Station, the two switches and the note: what a refueling needs besides amounts and odometer. */
export function RefuelingDetailFields({
  control,
  setFocus,
  stationSuggestion,
  recentStations,
  onStationLayout,
  onStationFocusChange,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const loading = stationSuggestion?.isLoading ?? false;
  // The hint and the loading text share the live hint below the field.
  const hint = loading
    ? { text: t("refuelingForm.nearestStationLoading"), isWarning: false }
    : stationSuggestion?.hint;
  const warning = hint?.isWarning;

  return (
    <>
      <View onLayout={onStationLayout}>
        <FormTextField
          control={control}
          name="stationName"
          label={t("refuelingForm.station")}
          icon="gas-station"
          errorText={refuelingErrorText}
          autoCapitalize="words"
          helperText={hint?.text}
          helperColor={warning ? colors.warningStrong : undefined}
          helperIcon={warning ? "alert-outline" : undefined}
          helperLive
          right={
            stationSuggestion && (
              <TextInput.Icon
                icon={loading ? renderLoadingIcon : "crosshairs-gps"}
                onPress={() => {
                  // The hint below the field would sit behind the open keyboard.
                  Keyboard.dismiss();
                  stationSuggestion.onSuggest();
                }}
                disabled={loading}
                // A tap is no wish to type: without this the keyboard opens and hides the hint.
                forceTextInputFocus={false}
                style={styles.suggestionButton}
                accessibilityLabel={t("refuelingForm.nearestStation")}
                accessibilityHint={t("refuelingForm.nearestStationHint")}
                accessibilityState={{ disabled: loading, busy: loading }}
              />
            )
          }
          returnKeyType="next"
          onSubmitEditing={() => setFocus("note")}
          onFocusChange={onStationFocusChange}
        />
      </View>
      {recentStations && <RecentStationChips {...recentStations} />}
      {stationSuggestion?.onOpenSettings && (
        <Button
          icon="cog-outline"
          onPress={stationSuggestion.onOpenSettings}
          contentStyle={styles.settingsButton}
        >
          {t("stations.openSettings")}
        </Button>
      )}
      <FormSwitch control={control} name="isFullTank" label={t("refuelingForm.fullTank")} />
      <FormSwitch
        control={control}
        name="previousMissed"
        label={t("refuelingForm.previousMissed")}
        description={t("refuelingForm.previousMissedHint")}
      />
      <FormTextField
        control={control}
        name="note"
        label={t("refuelingForm.note")}
        icon="note-text-outline"
        errorText={refuelingErrorText}
        multiline
      />
    </>
  );
}

const styles = StyleSheet.create({
  // TextInput.Icon passes this style to its IconButton, replacing Paper's adornment margin 0, so the
  // button keeps IconButton's default 6 dp margin as before. ICON_BUTTON_TOUCH (margin 0) would move it.
  suggestionButton: {
    width: sizes("touch-min"),
    height: sizes("touch-min"),
  },
  settingsButton: {
    minHeight: sizes("touch-min"),
  },
});
