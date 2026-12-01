import type { ComputedAmount } from "@/features/refuelings/logic/computeMissing";
import { UNIT_EURO, UNIT_LITER, UNIT_PRICE_PER_LITER } from "@/lib/format";

export type AmountFieldConfig = {
  name: "volumeLiters" | "pricePerLiter" | "totalEuros";
  labelKey: "refuelingForm.volume" | "refuelingForm.pricePerLiter" | "refuelingForm.total";
  icon: string;
  unit: string;
  /** The value the app computes into this field when it is the empty one. */
  computes: ComputedAmount["field"];
  /** Field that gets the focus on "next". */
  next: "pricePerLiter" | "totalEuros" | "odometerKm";
};

export const AMOUNT_FIELDS: AmountFieldConfig[] = [
  {
    name: "volumeLiters",
    labelKey: "refuelingForm.volume",
    icon: "gas-station-outline",
    unit: UNIT_LITER,
    computes: "volumeMl",
    next: "pricePerLiter",
  },
  {
    name: "pricePerLiter",
    labelKey: "refuelingForm.pricePerLiter",
    icon: "tag-outline",
    unit: UNIT_PRICE_PER_LITER,
    computes: "pricePerLiterTenthCents",
    next: "totalEuros",
  },
  {
    name: "totalEuros",
    labelKey: "refuelingForm.total",
    icon: "cash",
    unit: UNIT_EURO,
    computes: "totalCents",
    next: "odometerKm",
  },
];
