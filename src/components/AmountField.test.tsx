import { screen } from "@testing-library/react-native";
import { useForm } from "react-hook-form";

import type { ComputedAmount } from "@/features/refuelings/logic/computeMissing";
import type { RefuelingFormValues } from "@/features/refuelings/logic/formValues";
import type { RefuelingInput } from "@/features/refuelings/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { AmountField } from "./AmountField";
import { AMOUNT_FIELDS } from "./amountFields";

const VOLUME = 0;
const PRICE = 1;
const TOTAL = 2;

function Harness({ computed, fieldIndex }: { computed: ComputedAmount; fieldIndex: number }) {
  const { control, setFocus } = useForm<RefuelingFormValues, unknown, RefuelingInput>();
  return (
    <AmountField
      control={control}
      setFocus={setFocus}
      computed={computed}
      config={AMOUNT_FIELDS[fieldIndex]}
    />
  );
}

describe("AmountField computed hint", () => {
  it("reads the computed price per liter in spoken form", async () => {
    await renderWithProviders(
      <Harness computed={{ field: "pricePerLiterTenthCents", value: 1749 }} fieldIndex={PRICE} />,
    );

    expect(screen.getByLabelText("Wird berechnet: 1 Euro 74,9 Cent pro Liter")).toBeTruthy();
  });

  it("leaves the computed total to its written text", async () => {
    await renderWithProviders(
      <Harness computed={{ field: "totalCents", value: 18240 }} fieldIndex={TOTAL} />,
    );

    expect(screen.getByText("Wird berechnet: 182,40 €")).toBeTruthy();
  });

  it("leaves the computed volume to its written text", async () => {
    await renderWithProviders(
      <Harness computed={{ field: "volumeMl", value: 52400 }} fieldIndex={VOLUME} />,
    );

    expect(screen.getByText("Wird berechnet: 52,4 L")).toBeTruthy();
  });
});
