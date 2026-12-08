import { useEffect } from "react";
import type { UseFormClearErrors } from "react-hook-form";

import type { RefuelingFormValues } from "../logic/formValues";

/**
 * Drops the error above the save button once `trigger` changes, e.g. the "remove the photo"
 * message after the photo is gone: it no longer applies and would only confuse.
 */
export function useClearSaveErrorOnChange(
  clearErrors: UseFormClearErrors<RefuelingFormValues>,
  trigger: unknown,
) {
  useEffect(() => {
    clearErrors("root");
  }, [trigger, clearErrors]);
}
