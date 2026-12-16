import { useEffect } from "react";
import { type Control, useFormState } from "react-hook-form";

import { type RevealField } from "../logic/focusedField";
import type { RefuelingFormValues } from "../logic/formValues";
import type { RefuelingInput } from "../types";

/**
 * Keeps the block of the focused field with its error text in view while the field has an
 * error, and again after each save attempt. The target id is the field name. Layout events alone
 * do not suffice: `useRevealOnGrow` scrolls only when a target grows, but the error can replace a
 * hint of the same height (odometer) or appear before the field has the focus (after "Speichern"),
 * and Android scrolls only the input itself into view, not the text below it. Losing the focus or
 * fixing the error ends it, so the form never jumps away from the field the user is editing.
 */
export function useFocusedErrorReveal(
  control: Control<RefuelingFormValues, unknown, RefuelingInput>,
  focusedField: RevealField | null,
  revealTarget: (id: string) => () => void,
) {
  const { errors, submitCount } = useFormState({ control });
  const hasError = focusedField !== null && errors[focusedField] !== undefined;

  useEffect(() => {
    if (focusedField === null || !hasError) return;
    return revealTarget(focusedField);
  }, [focusedField, hasError, submitCount, revealTarget]);
}
