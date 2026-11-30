import type { Control, UseFormSetFocus } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { ActivityIndicator, TextInput } from "react-native-paper";

import type { RefuelingFormValues } from "@/features/refuelings/logic/formValues";
import { refuelingErrorText } from "@/features/refuelings/messages";
import type { RefuelingInput, StationSuggestionModel } from "@/features/refuelings/types";
import { sizes, useAppTheme } from "@/lib/theme";

import { FormSwitch } from "./FormSwitch";
import { FormTextField } from "./FormTextField";

type Props = {
  control: Control<RefuelingFormValues, unknown, RefuelingInput>;
  setFocus: UseFormSetFocus<RefuelingFormValues>;
  /** Adds the "Nächste Tankstelle" button to the station field; without it the field is plain text. */
  stationSuggestion?: StationSuggestionModel;
};

/** Station, the two switches and the note: what a refueling needs besides amounts and odometer. */
export function RefuelingDetailFields({ control, setFocus, stationSuggestion }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const loading = stationSuggestion?.isLoading ?? false;
  // The hint and the loading text share the live hint below the field.
  const hint = loading ? t("refuelingForm.nearestStationLoading") : stationSuggestion?.hint;

  return (
    <>
      <FormTextField
        control={control}
        name="stationName"
        label={t("refuelingForm.station")}
        icon="gas-station"
        errorText={refuelingErrorText}
        autoCapitalize="words"
        helperText={hint}
        helperColor={loading ? undefined : colors.warningStrong}
        helperIcon={loading ? undefined : "alert-outline"}
        helperLive
        right={
          stationSuggestion && (
            <TextInput.Icon
              icon={loading ? () => <ActivityIndicator size="small" /> : "crosshairs-gps"}
              onPress={stationSuggestion.onSuggest}
              disabled={loading}
              // A tap is no wish to type: without this the keyboard opens and hides the hint.
              forceTextInputFocus={false}
              style={styles.suggestionButton}
              accessibilityLabel={t("refuelingForm.nearestStation")}
            />
          )
        }
        returnKeyType="next"
        onSubmitEditing={() => setFocus("note")}
      />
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
  // Paper's icon button is 40 dp; the field is 56 dp high, so the 48 dp target fits inside.
  suggestionButton: {
    width: sizes("touch-min"),
    height: sizes("touch-min"),
  },
});
