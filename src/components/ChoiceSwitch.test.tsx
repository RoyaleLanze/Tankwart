import { screen } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { SEGMENT_HIT_SLOP } from "@/lib/theme";
import { renderWithProviders } from "@/test/renderWithProviders";

import { ChoiceSwitch } from "./ChoiceSwitch";

const DEFAULT_WINDOW = Dimensions.get("window");
const NORMAL_FONT_SCALE = 1;

describe("ChoiceSwitch", () => {
  // Jest's default font scale is 2, which would render the stacked buttons instead of segments.
  beforeEach(() => Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale: NORMAL_FONT_SCALE } }));
  afterEach(() => Dimensions.set({ window: DEFAULT_WINDOW }));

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
