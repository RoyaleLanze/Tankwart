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
  formatLiters,
  formatPricePerLiter,
  formatPricePerLiterText,
} from "@/lib/format";
import { spacing, useAppTheme } from "@/lib/theme";

import type { AmountFieldConfig } from "./amountFields";
import { FormTextField } from "./FormTextField";

export type FormProps = {
  control: Control<RefuelingFormValues, unknown, RefuelingInput>;
  setFocus: UseFormSetFocus<RefuelingFormValues>;
};

/** The computed value as text, e.g. "52,4 L" or "1,749 €/L". */
function formatComputed({ field, value }: ComputedAmount): string {
  if (field === "volumeMl") return formatLiters(value);
  if (field === "totalCents") return formatEuro(value);
  return formatPricePerLiterText(value);
}

/** The computed price as spoken text, since "€/L" reads badly; liters and euros read fine as text. */
function spokenComputed({ field, value }: ComputedAmount): string | undefined {
  return field === "pricePerLiterTenthCents"
    ? formatPricePerLiter(value).accessibilityLabel
    : undefined;
}

/** One amount field. As the computed one it gets the tonal look and the "computed" label. */
export function AmountField({
  control,
  setFocus,
  computed,
  sharedErrorHint,
  config: { name, labelKey, icon, unit, computes, next },
}: FormProps & {
  computed: ComputedAmount | null;
  config: AmountFieldConfig;
  /** Set on the first field that has the shared "too few values" error: it reads the text. */
  sharedErrorHint?: string;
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
          isComputed ? t("refuelingForm.computed", { value: formatComputed(computed) }) : undefined
        }
        helperLive={isComputed}
        helperAccessibilityLabel={
          spoken ? t("refuelingForm.computed", { value: spoken }) : undefined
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

/**
 * Paper's outlined input is 56 dp high (MD3, design-system.md → TextField) and draws its outline
 * 6 dp below the top edge, leaving room for the label. Both values are fixed inside Paper and not
 * exported, and the computed label has to line up with the outline.
 */
const PAPER_INPUT_HEIGHT = 56;
const PAPER_OUTLINE_OFFSET = 6;
const AFFIX_MARGIN = spacing("space-4");

const styles = StyleSheet.create({
  computedAffix: {
    position: "absolute",
    top: PAPER_OUTLINE_OFFSET,
    right: AFFIX_MARGIN,
    height: PAPER_INPUT_HEIGHT - PAPER_OUTLINE_OFFSET,
    justifyContent: "center",
    // Touches go to the field below.
    pointerEvents: "none",
  },
});
