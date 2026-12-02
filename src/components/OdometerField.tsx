import type { Control, UseFormSetFocus } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { TextInput } from "react-native-paper";

import type { RefuelingFormValues } from "@/features/refuelings/logic/formValues";
import type { RefuelingWarningCode } from "@/features/refuelings/logic/rules";
import { refuelingErrorText, refuelingWarningText } from "@/features/refuelings/messages";
import type { RefuelingInput } from "@/features/refuelings/types";
import { formatKm, UNIT_KM } from "@/lib/format";
import { useAppTheme } from "@/lib/theme";

import { FormTextField } from "./FormTextField";

type Props = {
  control: Control<RefuelingFormValues, unknown, RefuelingInput>;
  setFocus: UseFormSetFocus<RefuelingFormValues>;
  /** Warning for the odometer; does not block saving. Replaces the last-odometer hint. */
  warning?: RefuelingWarningCode;
  /** The reading before the entered date; shown below the field unless there is a warning. */
  lastOdometerKm: number;
};

/** Odometer input. Below it: the warning, else the last reading; a validation error replaces both. */
export function OdometerField({ control, setFocus, warning, lastOdometerKm }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <FormTextField
      control={control}
      name="odometerKm"
      label={t("refuelingForm.odometer")}
      icon="speedometer"
      right={<TextInput.Affix text={UNIT_KM} />}
      helperText={
        warning
          ? refuelingWarningText(warning)
          : t("refuelingForm.lastOdometer", { km: formatKm(lastOdometerKm) })
      }
      helperColor={warning ? colors.warningStrong : undefined}
      helperIcon={warning ? "alert-outline" : undefined}
      helperLive
      errorText={refuelingErrorText}
      keyboardType="number-pad"
      returnKeyType="next"
      onSubmitEditing={() => setFocus("stationName")}
    />
  );
}
