import { decimalSeparator } from "@/lib/format";
import type { Vehicle } from "@/features/vehicles/types";

import { formValuesOf } from "../logic/formValues";
import type { Refueling } from "../types";
import { withReceipt } from "./receiptSave";
import { useReceiptPhoto } from "./useReceiptPhoto";
import { useRefuelingForm } from "./useRefuelingForm";
import { useUpdateRefueling } from "./useUpdateRefueling";

/**
 * The form for a stored refueling: starts with its values and updates the same row. No draft
 * (the stored row is the starting point) and no read-back (updating the same values twice is
 * harmless).
 */
export function useEditRefuelingForm(
  vehicle: Vehicle,
  refuelings: readonly Refueling[],
  refueling: Refueling,
) {
  const saveRefueling = useUpdateRefueling(vehicle.id, refueling.id);
  const receipt = useReceiptPhoto(vehicle.id, refueling.id, refueling.receiptPath);
  const form = useRefuelingForm(vehicle, refuelings, {
    id: refueling.id,
    defaultValues: formValuesOf(refueling, decimalSeparator()),
    save: withReceipt(saveRefueling, receipt.applyPhoto),
  });
  return { ...form, receipt: receipt.field };
}
