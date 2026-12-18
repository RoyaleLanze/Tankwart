import { StyleSheet } from "react-native";
import { screen } from "@testing-library/react-native";
import { useForm } from "react-hook-form";

import type { ComputedAmount } from "@/features/refuelings/logic/computeMissing";
import type { RefuelingFormValues } from "@/features/refuelings/logic/formValues";
import type { RefuelingInput } from "@/features/refuelings/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { AmountField } from "./AmountField";
import { AMOUNT_FIELDS } from "./amountFields";

function Harness({ computed }: { computed: ComputedAmount }) {
  const { control, setFocus } = useForm<RefuelingFormValues, unknown, RefuelingInput>();
  return (
    <AmountField
      control={control}
      setFocus={setFocus}
      computed={computed}
      config={AMOUNT_FIELDS.find((config) => config.computes === computed.field)!}
    />
  );
}

describe("AmountField computed hint", () => {
  it("reads the computed price per liter in spoken form", async () => {
    await renderWithProviders(
      <Harness computed={{ field: "pricePerLiterTenthCents", value: 1749 }} />,
    );

    expect(screen.getByLabelText("Wird berechnet: 1 Euro 74,9 Cent pro Liter")).toBeTruthy();
  });

  it("reads the computed total with 'Euro' and shows it with the € sign", async () => {
    await renderWithProviders(<Harness computed={{ field: "totalCents", value: 18240 }} />);

    expect(screen.getByLabelText("Wird berechnet: 182,40 Euro")).toBeTruthy();
    expect(screen.getByText("Wird berechnet: 182,40 €")).toBeTruthy();
  });

  it("leaves the computed volume to its written text", async () => {
    await renderWithProviders(<Harness computed={{ field: "volumeMl", value: 52400 }} />);

    expect(screen.getByText("Wird berechnet: 52,4 L")).toBeTruthy();
  });
});

describe("AmountField hint", () => {
  const hint = { text: "Preis von Aral, Stand 09:52", spoken: "Preis von Aral, Stand 09:52 Uhr" };
  const priceConfig = AMOUNT_FIELDS.find(({ name }) => name === "pricePerLiter")!;

  function PriceHarness() {
    const { control, setFocus } = useForm<RefuelingFormValues, unknown, RefuelingInput>();
    return (
      <AmountField
        control={control}
        setFocus={setFocus}
        computed={null}
        hint={hint}
        config={priceConfig}
      />
    );
  }

  it("shows the hint, and reads its spoken form, under the price field", async () => {
    await renderWithProviders(<PriceHarness />);

    expect(screen.getByText(hint.text, { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByLabelText(hint.spoken, { includeHiddenElements: true })).toBeTruthy();
  });
});

// Paper's outline starts 6 dp below the top, so the input is 54 dp for a 56 dp outline.
const INPUT_HEIGHT_FOR_56_DP_OUTLINE = 54;

describe("AmountField height", () => {
  it("keeps the 56 dp outline with the tonal background of the computed field", async () => {
    await renderWithProviders(<Harness computed={{ field: "totalCents", value: 18240 }} />);

    const input = screen.getByTestId("text-input-outlined", { includeHiddenElements: true });
    const style = StyleSheet.flatten(input.props.style);
    expect(style.height).toBe(INPUT_HEIGHT_FOR_56_DP_OUTLINE);
  });

  it("lays the computed label exactly over the outline", async () => {
    await renderWithProviders(<Harness computed={{ field: "totalCents", value: 18240 }} />);

    const label = screen.getByText("berechnet", { includeHiddenElements: true });
    const style = StyleSheet.flatten(label.parent?.props.style);
    expect(style.top).toBe(6);
    expect(style.height).toBe(56);
  });
});
