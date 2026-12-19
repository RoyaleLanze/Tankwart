import { Controller, type Control, type FieldPathByValue, type FieldValues } from "react-hook-form";

import { SwitchRow } from "@/components/SwitchRow";

type Props<T extends FieldValues, TTransformed> = {
  control: Control<T, unknown, TTransformed>;
  /** Must be a boolean field. */
  name: FieldPathByValue<T, boolean>;
  /** Visible label, also read by the screen reader. */
  label: string;
  /** Explains what the switch changes; shown below the label. */
  description?: string;
};

/** On/off setting bound to react-hook-form: adapts the field to a SwitchRow. */
export function FormSwitch<T extends FieldValues, TTransformed = T>({
  control,
  name,
  label,
  description,
}: Props<T, TTransformed>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <SwitchRow
          label={label}
          description={description}
          value={field.value === true}
          onChange={field.onChange}
        />
      )}
    />
  );
}
