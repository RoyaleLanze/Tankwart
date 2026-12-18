import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { TextInput } from "react-native-paper";

import { HelperText } from "@/components/HelperText";
import { formatDate, formatDateNumeric } from "@/lib/format";
import { isoDateToLocalDate } from "@/lib/isoDate";
import { ICON_BUTTON_TOUCH, TEXT_FIELD_STYLE } from "@/lib/theme";
import { todayIsoDate } from "@/lib/today";

// TTransformed: the values after validation, when the schema turns the text into other types.
type Props<T extends FieldValues, TTransformed = T> = {
  control: Control<T, unknown, TTransformed>;
  /** A field of type string that holds an ISO date (YYYY-MM-DD). */
  name: Path<T>;
  label: string;
  icon: string;
  /** Shown under the field while it has no error; also read as the accessibility hint. */
  hint: string;
  /** Turns a validation code from the schema into the text shown to the user (ADR 0014). */
  errorText: (message: string) => string;
};

/**
 * Date field that opens the native Android calendar dialog instead of taking typed text.
 * The form value stays an ISO date; the future is blocked in the dialog (M4), the schema still
 * validates it.
 */
export function FormDateField<T extends FieldValues, TTransformed = T>({
  control,
  name,
  label,
  icon,
  hint,
  errorText,
}: Props<T, TTransformed>) {
  const { t } = useTranslation();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { error } }) => {
        const isoDate = String(field.value ?? "");
        // A restored draft may hold text that is no date; the field then shows nothing.
        const selected = isoDateToLocalDate(isoDate);
        const shownError = error ? errorText(error.message ?? "") : undefined;
        const value = selected
          ? t("refuelingForm.dateSpoken", { label, date: formatDate(isoDate) })
          : t("refuelingForm.dateEmptySpoken", { label });
        const spoken = shownError
          ? t("refuelingForm.dateErrorSpoken", { value, error: shownError })
          : value;

        const openDialog = () =>
          DateTimePickerAndroid.open({
            mode: "date",
            value: selected ?? new Date(),
            maximumDate: new Date(),
            onValueChange: (_event, date) => field.onChange(todayIsoDate(date)),
            onDismiss: field.onBlur,
          });

        return (
          <View>
            <Pressable
              onPress={openDialog}
              accessibilityRole="button"
              accessibilityLabel={spoken}
              accessibilityHint={hint}
            >
              {/* The text field only displays; the Pressable receives the touch. */}
              <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
                <TextInput
                  mode="outlined"
                  style={TEXT_FIELD_STYLE}
                  label={label}
                  value={selected ? formatDateNumeric(isoDate) : ""}
                  editable={false}
                  error={error !== undefined}
                  left={
                    <TextInput.Icon
                      icon={icon}
                      style={ICON_BUTTON_TOUCH}
                      accessible={false}
                      focusable={false}
                    />
                  }
                />
              </View>
            </Pressable>
            <View accessibilityLiveRegion="polite">
              {shownError ? (
                <HelperText type="error">{shownError}</HelperText>
              ) : (
                <HelperText type="info" importantForAccessibility="no">
                  {hint}
                </HelperText>
              )}
            </View>
          </View>
        );
      }}
    />
  );
}
