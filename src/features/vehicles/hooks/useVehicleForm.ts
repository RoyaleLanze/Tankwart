import { zodResolver } from "@hookform/resolvers/zod";
import { useRef } from "react";
import { useForm, type DefaultValues, type UseFormSetError } from "react-hook-form";

import type { VehicleEditErrors } from "../logic/vehicleEditRules";
import { vehicleSchema, vehicleToFormValues, type VehicleFormValues } from "../logic/vehicleSchema";
import { SavedButDiffersError } from "../logic/saveRetry";
import { SAVE_ERROR_TEXT, SAVED_BUT_DIFFERS_TEXT, vehicleEditErrorMessage } from "../messages";
import type { VehicleInput } from "../types";

/** A new vehicle: every text field empty, no fuel type chosen. */
const EMPTY_FORM: DefaultValues<VehicleFormValues> = {
  name: "",
  initialOdometerKm: "",
  tankCapacityLiters: "",
  makeModel: "",
  licensePlate: "",
  consumptionLitersPer100Km: "",
};

/** The fields `validate` can report, in the order they appear in the form. */
const EDIT_ERROR_FIELDS = ["initialOdometerKm", "tankCapacityLiters"] as const;

/** Shows the errors at their fields and focuses the first one; true if there were any. */
function showFieldErrors(
  errors: VehicleEditErrors,
  setError: UseFormSetError<VehicleFormValues>,
): boolean {
  const failed = EDIT_ERROR_FIELDS.filter((field) => errors[field] !== undefined);
  failed.forEach((field, index) => {
    const error = errors[field];
    if (!error) return;
    const message = vehicleEditErrorMessage(error);
    setError(field, { type: error.code, message }, { shouldFocus: index === 0 });
  });
  return failed.length > 0;
}

/**
 * Form state for adding or editing a vehicle. The fields hold text; after validation, `save`
 * gets the vehicle in database units (ADR 0009). When editing, `stored` is the vehicle whose
 * values the form starts with; react-hook-form reads them only once. `validate` is a check
 * that needs data beyond the form, e.g. the vehicle's refuelings. It runs on the parsed input,
 * and nothing is saved while it reports errors. Passing it in keeps this hook free of data
 * loading, and adding a vehicle free of the check.
 */
export function useVehicleForm(
  save: (input: VehicleInput) => Promise<unknown>,
  stored?: VehicleInput,
  validate?: (input: VehicleInput) => VehicleEditErrors,
) {
  const { control, handleSubmit, setError, setFocus, formState } = useForm<
    VehicleFormValues,
    unknown,
    VehicleInput
  >({
    resolver: zodResolver(vehicleSchema),
    defaultValues: stored ? vehicleToFormValues(stored) : EMPTY_FORM,
  });

  // react-hook-form does not block a second submit while the first one runs. The keyboard's
  // action key can still submit while the button is disabled, which would save twice.
  const isSaving = useRef(false);

  const submitValidForm = handleSubmit(async (input) => {
    // Deliberately two phases: the edit errors only show once the schema passes, because
    // `validate` needs the parsed input. A form with both kinds of error shows the schema's first.
    if (validate && showFieldErrors(validate(input), setError)) return;
    try {
      await save(input);
    } catch (error) {
      // The form keeps every value, so the user can try again without typing anything (M15).
      const message =
        error instanceof SavedButDiffersError ? SAVED_BUT_DIFFERS_TEXT : SAVE_ERROR_TEXT;
      setError("root", { message });
    }
  });

  async function submit() {
    if (isSaving.current) return;
    isSaving.current = true;
    try {
      // Called without the press event: react-hook-form only needs it for web forms.
      await submitValidForm();
    } finally {
      isSaving.current = false;
    }
  }

  return {
    control,
    setFocus,
    submit,
    isSubmitting: formState.isSubmitting,
    /** Error from the server, shown above the button. */
    submitError: formState.errors.root?.message,
  };
}
