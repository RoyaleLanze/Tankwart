import { screen } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { SEGMENT_HIT_SLOP } from "@/lib/theme";
import { renderWithProviders } from "@/test/renderWithProviders";

import { ChoiceSwitch } from "./ChoiceSwitch";

const DEFAULT_WINDOW = Dimensions.get("window");
const NORMAL_FONT_SCALE = 1;
/** Well above LARGE_FONT_SCALE, so the stacked layout does not depend on the Jest default. */
const LARGE_TEST_FONT_SCALE = 2;

const OPTIONS = [
  { value: "a", label: "Anmelden" },
  { value: "b", label: "Registrieren" },
] as const;

function renderSwitch() {
  return renderWithProviders(
    <ChoiceSwitch value="a" options={OPTIONS} onChange={jest.fn()} groupLabel="Modus" />,
  );
}

function checkedOf(role: "button" | "radio", name: string): boolean | undefined {
  return screen.getByRole(role, { name }).props.accessibilityState?.checked;
}

/** The weight of the label text of an option, whichever layout renders it. */
function weightOf(label: string): string | number | undefined {
  return StyleSheet.flatten(screen.getByText(label).props.style)?.fontWeight;
}

describe("ChoiceSwitch", () => {
  // Jest's default font scale is 2, which would render the stacked buttons instead of segments.
  beforeEach(() => Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale: NORMAL_FONT_SCALE } }));
  afterEach(() => Dimensions.set({ window: DEFAULT_WINDOW }));

  it("shows the selected segment bolder and marks it as checked", async () => {
    await renderSwitch();

    expect(Number(weightOf("Anmelden"))).toBeGreaterThan(Number(weightOf("Registrieren")));
    // Paper's segments are buttons with a checked state, not radios.
    expect(checkedOf("button", "Anmelden")).toBe(true);
    expect(checkedOf("button", "Registrieren")).toBe(false);
  });

  it("extends the touch area of every segment to the full segment height", async () => {
    await renderWithProviders(
      <ChoiceSwitch
        value="a"
        options={[
          { value: "a", label: "Anmelden" },
          { value: "b", label: "Registrieren" },
        ]}
        onChange={jest.fn()}
        groupLabel="Modus"
      />,
    );

    const segments = screen.getAllByRole("button");
    expect(segments).toHaveLength(2);
    for (const segment of segments) {
      expect(segment.props.hitSlop).toEqual(SEGMENT_HIT_SLOP);
    }
  });
});

describe("ChoiceSwitch at a large system font", () => {
  beforeEach(() =>
    Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale: LARGE_TEST_FONT_SCALE } }),
  );
  afterEach(() => Dimensions.set({ window: DEFAULT_WINDOW }));

  it("stacks radio buttons, the selected one bolder and checked", async () => {
    await renderSwitch();

    expect(Number(weightOf("Anmelden"))).toBeGreaterThan(Number(weightOf("Registrieren")));
    expect(screen.getByRole("radio", { name: "Anmelden" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Registrieren" })).not.toBeChecked();
  });
});
