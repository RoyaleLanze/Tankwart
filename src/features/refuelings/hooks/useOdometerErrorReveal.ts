import { useEffect } from "react";
import { type Control, useFormState } from "react-hook-form";

import type { RefuelingFormValues } from "../logic/formValues";
import type { RefuelingInput } from "../types";

/**
 * Brings the odometer field with its error text into view once the field has the focus and an
 * error. The error replaces a hint of the same height, so no layout change triggers a scroll, and
 * Android scrolls only the input itself into view, not the text below it.
 */
export function useOdometerErrorReveal(
  control: Control<RefuelingFormValues, unknown, RefuelingInput>,
  isFocused: boolean,
  reveal: () => void,
) {
  const { errors } = useFormState({ control, name: "odometerKm" });
  const hasError = errors.odometerKm !== undefined;

  useEffect(() => {
    if (isFocused && hasError) reveal();
    // `reveal` changes with every render; it only has to run when the focus or the error changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFocused, hasError]);
}
