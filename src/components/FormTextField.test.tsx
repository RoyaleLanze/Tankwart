import { StyleSheet } from "react-native";
import { screen } from "@testing-library/react-native";
import { useForm } from "react-hook-form";

import { renderWithProviders } from "@/test/renderWithProviders";

import { FormTextField } from "./FormTextField";

type Values = { km: string };

function Harness({ isLive }: { isLive: boolean }) {
  const { control } = useForm<Values>({ defaultValues: { km: "" } });
  return (
    <FormTextField
      control={control}
      name="km"
      label="Kilometerstand"
      errorText={(message) => message}
      helperText="1,5 €/L"
      helperAccessibilityLabel="1 Euro 50 Cent pro Liter"
      helperLive={isLive}
    />
  );
}

describe("FormTextField helperAccessibilityLabel", () => {
  it("labels the live hint with the spoken text", async () => {
    await renderWithProviders(<Harness isLive />);

    expect(screen.getByLabelText("1 Euro 50 Cent pro Liter")).toBeTruthy();
  });

  it("makes the spoken text the accessibility hint of a static hint", async () => {
    await renderWithProviders(<Harness isLive={false} />);

    expect(screen.getByLabelText("Kilometerstand").props.accessibilityHint).toBe(
      "1 Euro 50 Cent pro Liter",
    );
  });
});

function IconHarness() {
  const { control } = useForm<Values>({ defaultValues: { km: "" } });
  return (
    <FormTextField
      control={control}
      name="km"
      label="Kilometerstand"
      icon="email-outline"
      errorText={(message) => message}
    />
  );
}

describe("FormTextField icon", () => {
  it("keeps the decorative icon out of the keyboard focus order", async () => {
    await renderWithProviders(<IconHarness />);

    // On Android `accessible` also sets the native focusable flag, so both must be false.
    const iconButton = screen.getByTestId("left-icon-adornment", { includeHiddenElements: true });
    expect(iconButton.props.accessible).toBe(false);
    expect(iconButton.props.focusable).toBe(false);
  });
});

// Paper's outline starts 6 dp below the top, so the input is 54 dp for a 56 dp outline.
const INPUT_HEIGHT_FOR_56_DP_OUTLINE = 54;

describe("FormTextField height", () => {
  it("gives the field a 56 dp outline", async () => {
    await renderWithProviders(<Harness isLive={false} />);

    const style = StyleSheet.flatten(screen.getByLabelText("Kilometerstand").props.style);
    expect(style.height).toBe(INPUT_HEIGHT_FOR_56_DP_OUTLINE);
  });

  it("keeps the height when the caller passes its own style", async () => {
    function Styled() {
      const { control } = useForm<Values>({ defaultValues: { km: "" } });
      return (
        <FormTextField
          control={control}
          name="km"
          label="Kilometerstand"
          errorText={(message) => message}
          style={{ backgroundColor: "red" }}
        />
      );
    }
    await renderWithProviders(<Styled />);

    const style = StyleSheet.flatten(screen.getByLabelText("Kilometerstand").props.style);
    expect(style.height).toBe(INPUT_HEIGHT_FOR_56_DP_OUTLINE);
  });

  it("lets a multiline field grow from the 56 dp outline", async () => {
    function Multi() {
      const { control } = useForm<Values>({ defaultValues: { km: "" } });
      return (
        <FormTextField
          control={control}
          name="km"
          label="Notiz"
          errorText={(message) => message}
          multiline
        />
      );
    }
    await renderWithProviders(<Multi />);

    const style = StyleSheet.flatten(screen.getByLabelText("Notiz").props.style);
    expect(style.height).toBeUndefined();
    expect(style.minHeight).toBe(INPUT_HEIGHT_FOR_56_DP_OUTLINE);
  });
});
