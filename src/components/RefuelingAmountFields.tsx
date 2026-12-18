import { useFormState, type Control, type UseFormSetFocus } from "react-hook-form";
import { StyleSheet, View } from "react-native";

import type { ComputedAmount } from "@/features/refuelings/logic/computeMissing";
import { isAmountsMissing } from "@/features/refuelings/logic/formSchema";
import type { RefuelingFormValues } from "@/features/refuelings/logic/formValues";
import { refuelingErrorText } from "@/features/refuelings/messages";
import type { RefuelingInput } from "@/features/refuelings/types";
import { spacing } from "@/lib/theme";

import { AmountField } from "./AmountField";
import { AMOUNT_FIELDS, type AmountHint } from "./amountFields";
import { AmountsHint } from "./AmountsHint";

type Props = {
  control: Control<RefuelingFormValues, unknown, RefuelingInput>;
  setFocus: UseFormSetFocus<RefuelingFormValues>;
  /** The empty field the app is about to compute, see computedAmount(). */
  computed: ComputedAmount | null;
  /** Hint above the fields, e.g. how the missing value is computed. */
  hint: string;
  /** Hint below the price field, e.g. where a prefilled price comes from. */
  priceHint?: AmountHint;
};

const AMOUNT_NAMES = AMOUNT_FIELDS.map(({ name }) => name);

/** Volume, price per liter and total: two of the three are enough (M3). */
export function RefuelingAmountFields({ control, setFocus, computed, hint, priceHint }: Props) {
  const { errors } = useFormState({ control, name: AMOUNT_NAMES });
  const firstFailing = AMOUNT_NAMES.find((name) => isAmountsMissing(errors[name]?.message));
  const sharedError = firstFailing ? refuelingErrorText("amountsMissing") : undefined;
  return (
    <View style={styles.fields}>
      {/* The live region of the hint announces the error; only the first failing field reads it. */}
      <AmountsHint hint={hint} error={sharedError} />
      {AMOUNT_FIELDS.map((config) => (
        <AmountField
          key={config.name}
          control={control}
          setFocus={setFocus}
          computed={computed}
          config={config}
          hint={config.name === "pricePerLiter" ? priceHint : undefined}
          sharedErrorHint={config.name === firstFailing ? sharedError : undefined}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fields: {
    gap: spacing("space-4"),
  },
});
