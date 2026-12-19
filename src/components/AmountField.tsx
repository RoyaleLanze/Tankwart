import { useState } from "react";
import type { Control, UseFormSetFocus } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Text, TextInput } from "react-native-paper";

import type { ComputedAmount } from "@/features/refuelings/logic/computeMissing";
import { isAmountsMissing } from "@/features/refuelings/logic/formSchema";
import type { RefuelingFormValues } from "@/features/refuelings/logic/formValues";
import { refuelingErrorText } from "@/features/refuelings/messages";
import type { RefuelingInput } from "@/features/refuelings/types";
import {
  formatEuro,
  formatEuroSpoken,
  formatLiters,
  formatPricePerLiterSpoken,
  formatPricePerLiterText,
} from "@/lib/format";
import { PAPER_OUTLINE_OFFSET, sizes, spacing, useAppTheme } from "@/lib/theme";

import type { AmountFieldConfig, AmountHint } from "./amountFields";
import { FormTextField } from "./FormTextField";

type FormProps = {
  control: Control<RefuelingFormValues, unknown, RefuelingInput>;
  setFocus: UseFormSetFocus<RefuelingFormValues>;
};

/** The computed value as text, e.g. "52,4 L" or "1,749 €/L". */
function formatComputed({ field, value }: ComputedAmount): string {
  if (field === "volumeMl") return formatLiters(value);
  if (field === "totalCents") return formatEuro(value);
  return formatPricePerLiterText(value);
}

/** The computed value as spoken text, since "€" and "€/L" read badly; liters read fine as text. */
function spokenComputed({ field, value }: ComputedAmount): string | undefined {
  if (field === "totalCents") return formatEuroSpoken(value);
  return field === "pricePerLiterTenthCents" ? formatPricePerLiterSpoken(value) : undefined;
}

/** One amount field. As the computed one it gets the tonal look and the "computed" label. */
export function AmountField({
  control,
  setFocus,
  computed,
  sharedErrorHint,
  hint,
  config: { name, labelKey, icon, unit, computes, next },
}: FormProps & {
  computed: ComputedAmount | null;
  config: AmountFieldConfig;
  /** Set on the first field that has the shared "too few values" error: it reads the text. */
  sharedErrorHint?: string;
  /** Hint while the field is not the computed one, e.g. where a prefilled price comes from. */
  hint?: AmountHint;
}) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const [affixWidth, setAffixWidth] = useState(0);
  const isComputed = computed?.field === computes;
  const spoken = isComputed ? spokenComputed(computed) : undefined;
  const onAffixLayout = (event: LayoutChangeEvent) => setAffixWidth(event.nativeEvent.layout.width);

  return (
    <View>
      <FormTextField
        control={control}
        name={name}
        label={t(labelKey)}
        icon={icon}
        right={isComputed ? undefined : <TextInput.Affix text={unit} />}
        helperText={
          isComputed ? t("refuelingForm.computed", { value: formatComputed(computed) }) : hint?.text
        }
        helperLive={isComputed}
        helperAccessibilityLabel={
          isComputed
            ? spoken
              ? t("refuelingForm.computed", { value: spoken })
              : undefined
            : hint?.spoken
        }
        // design-system.md → TextField: tonal fill without a border (errors still get theirs).
        // The active outline stays, it is the focus indicator.
        style={isComputed ? { backgroundColor: colors.surfaceVariant } : undefined}
        outlineColor={isComputed ? "transparent" : undefined}
        // On the tonal fill onSurfaceVariant only reaches 4.3:1, so the label uses onSurface.
        theme={isComputed ? { colors: { onSurfaceVariant: colors.onSurface } } : undefined}
        // Keeps long values from running under the "computed" label.
        contentStyle={isComputed ? { paddingRight: affixWidth + 2 * AFFIX_MARGIN } : undefined}
        errorText={refuelingErrorText}
        isErrorShownElsewhere={isAmountsMissing}
        accessibilityHint={sharedErrorHint}
        keyboardType="decimal-pad"
        returnKeyType="next"
        onSubmitEditing={() => setFocus(next)}
      />
      {isComputed && (
        // Paper hides an affix while the field is empty and unfocused, so it is drawn here.
        <View style={styles.computedAffix} onLayout={onAffixLayout}>
          <Text
            variant="bodyLarge"
            style={{ color: colors.onSurface }}
            importantForAccessibility="no"
          >
            {t("refuelingForm.computedAffix")}
          </Text>
        </View>
      )}
    </View>
  );
}

const AFFIX_MARGIN = spacing("space-4");

const styles = StyleSheet.create({
  computedAffix: {
    position: "absolute",
    top: PAPER_OUTLINE_OFFSET,
    right: AFFIX_MARGIN,
    height: sizes("text-field"),
    justifyContent: "center",
    // Touches go to the field below.
    pointerEvents: "none",
  },
});
