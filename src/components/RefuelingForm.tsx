import { type ReactNode, useState } from "react";
import type { Control, UseFormSetFocus } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from "react-native";
import { Button } from "react-native-paper";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { HelperText } from "@/components/HelperText";
import type { ComputedAmount } from "@/features/refuelings/logic/computeMissing";
import { focusAfter, type RevealField } from "@/features/refuelings/logic/focusedField";
import type { RefuelingFormValues } from "@/features/refuelings/logic/formValues";
import type { LastOdometer } from "@/features/refuelings/logic/lastOdometer";
import type { RefuelingWarningCode } from "@/features/refuelings/logic/rules";
import { refuelingErrorText } from "@/features/refuelings/messages";
import type {
  ReceiptFieldModel,
  RecentStationsModel,
  RefuelingInput,
  StationSuggestionModel,
} from "@/features/refuelings/types";
import { sizes, spacing, useAppTheme } from "@/lib/theme";
import { useRevealOnGrow } from "@/lib/useRevealOnGrow";

import type { AmountHint } from "./amountFields";
import { FormDateField } from "./FormDateField";
import { OdometerField } from "./OdometerField";
import { ReceiptField } from "./ReceiptField";
import { useFocusedErrorReveal } from "@/features/refuelings/hooks/useFocusedErrorReveal";
import { useReceiptReveal } from "@/features/refuelings/hooks/useReceiptReveal";
import { RefuelingAmountFields } from "./RefuelingAmountFields";
import { RefuelingDetailFields } from "./RefuelingDetailFields";

type Props = {
  /** Shown above the fields, e.g. why sending failed (correcting only). */
  header?: ReactNode;
  /** A message between the fields and the save button, so it covers no field (e.g. a snackbar). */
  notice?: ReactNode;
  control: Control<RefuelingFormValues, unknown, RefuelingInput>;
  setFocus: UseFormSetFocus<RefuelingFormValues>;
  onSubmit: () => void;
  isSubmitting: boolean;
  /** Error that belongs to no field, shown above the button. */
  submitError?: string;
  /** The empty amount the app computes, see computedAmount(). */
  computed: ComputedAmount | null;
  /** Warning for the odometer; does not block saving. */
  odometerWarning?: RefuelingWarningCode;
  /** The reading before the entered date and its source, shown as a hint at the odometer field. */
  lastOdometer: LastOdometer;
  /** Hint above the three amount fields; differs between adding and editing. */
  amountsHint: string;
  /** Hint below the price field, e.g. where a prefilled price comes from (adding only). */
  priceHint?: AmountHint;
  /** The receipt photo field (M3). */
  receipt: ReceiptFieldModel;
  /** "Nächste Tankstelle" at the station field (adding only); without it there is no button. */
  stationSuggestion?: StationSuggestionModel;
  /** Quick picks of the latest stations below the station field (adding only). */
  recentStations?: RecentStationsModel;
  /** Shows a delete button at the end of the fields (editing only); opens the confirmation. */
  onDelete?: () => void;
  /** A deletion runs: both buttons are disabled, so nothing is saved meanwhile. */
  isDeleting?: boolean;
};

/**
 * Adding a refueling (M3, M4, mockup 7.4): the fields scroll, the save button stays at the
 * bottom (design-system.md → Layout).
 */
export function RefuelingForm({
  header,
  notice,
  control,
  setFocus,
  onSubmit,
  isSubmitting,
  submitError,
  computed,
  odometerWarning,
  lastOdometer,
  amountsHint,
  priceHint,
  receipt,
  stationSuggestion,
  recentStations,
  onDelete,
  isDeleting = false,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const isBusy = isSubmitting || isDeleting;
  // A warning or error below a field must not stay behind the keyboard and the save button.
  const [focusedField, setFocusedField] = useState<RevealField | null>(null);
  const focusChangeOf = (field: RevealField) => (isFocused: boolean) =>
    setFocusedField((current) => focusAfter(current, field, isFocused));
  const { scrollProps, onTargetLayoutFor, revealTarget } = useRevealOnGrow();
  useFocusedErrorReveal(control, focusedField, revealTarget);
  const receiptReveal = useReceiptReveal(receipt, onTargetLayoutFor);

  return (
    // The app is drawn edge to edge, so keep the button above the system navigation.
    <SafeAreaView edges={["bottom"]} style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior="padding"
        keyboardVerticalOffset={insets.top + sizes("top-app-bar")}
      >
        <ScrollView
          {...scrollProps}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {header}
          <FormDateField
            control={control}
            name="refueledOn"
            label={t("refuelingForm.date")}
            icon="calendar-outline"
            hint={t("refuelingForm.dateHint")}
            errorText={refuelingErrorText}
          />
          <RefuelingAmountFields
            control={control}
            setFocus={setFocus}
            computed={computed}
            hint={amountsHint}
            priceHint={priceHint}
          />
          <View
            onLayout={(event) =>
              onTargetLayoutFor("odometerKm", focusedField === "odometerKm", event)
            }
          >
            <OdometerField
              control={control}
              setFocus={setFocus}
              warning={odometerWarning}
              lastOdometer={lastOdometer}
              onFocusChange={focusChangeOf("odometerKm")}
            />
          </View>
          <RefuelingDetailFields
            control={control}
            setFocus={setFocus}
            stationSuggestion={stationSuggestion}
            recentStations={recentStations}
            onStationLayout={(event) =>
              onTargetLayoutFor("stationName", focusedField === "stationName", event)
            }
            onStationFocusChange={focusChangeOf("stationName")}
          />
          <ReceiptField {...receipt} {...receiptReveal} disabled={isBusy} />
          {onDelete && (
            <Button
              mode="contained"
              buttonColor={colors.errorContainer}
              textColor={colors.onErrorContainer}
              onPress={onDelete}
              disabled={isBusy}
              contentStyle={styles.buttonContent}
            >
              {t("common.delete")}
            </Button>
          )}
        </ScrollView>
        {notice}
        <View style={styles.footer}>
          {/* Always mounted: a live region only announces changes below a node that exists. */}
          <View
            accessibilityLiveRegion="assertive"
            style={submitError ? styles.submitError : undefined}
          >
            {submitError ? <HelperText type="error">{submitError}</HelperText> : null}
          </View>
          <Button
            mode="contained"
            onPress={onSubmit}
            loading={isSubmitting}
            disabled={isBusy}
            contentStyle={styles.buttonContent}
          >
            {t("common.save")}
          </Button>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: spacing("space-4"),
    padding: spacing("space-4"),
  },
  footer: {
    // No gap: the always mounted error wrapper is empty without an error and would add one.
    padding: spacing("space-4"),
  },
  // Air between a (possibly two-line) error and the save button, only while there is an error.
  submitError: {
    marginBottom: spacing("space-2"),
  },
  buttonContent: {
    minHeight: sizes("touch-min"),
  },
});
