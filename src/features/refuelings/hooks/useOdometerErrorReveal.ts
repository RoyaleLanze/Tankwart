import { useEffect } from "react";
import { type Control, useFormState } from "react-hook-form";

import type { RefuelingFormValues } from "../logic/formValues";
import type { RefuelingInput } from "../types";

/**
 * Keeps the odometer block with its error text in view while the field has the focus and an
 * error, and again after each save attempt. The error replaces a hint of the same height, so no
 * layout change triggers a scroll, and Android scrolls only the input itself into view, not the
 * text below it. Losing the focus or fixing the error ends it, so the form never jumps away from
 * the field the user is editing.
 */
export function useOdometerErrorReveal(
  control: Control<RefuelingFormValues, unknown, RefuelingInput>,
  isFocused: boolean,
  revealTarget: (id: string) => () => void,
  targetId: string,
) {
  const { errors, submitCount } = useFormState({ control, name: "odometerKm" });
  const hasError = errors.odometerKm !== undefined;

  useEffect(() => {
    if (!isFocused || !hasError) return;
    return revealTarget(targetId);
  }, [isFocused, hasError, submitCount, revealTarget, targetId]);
}
