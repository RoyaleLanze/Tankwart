import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { CHIP_MAX_LINES, FilterChipButton } from "./FilterChipButton";

const glyph = (name: "menu-down" | "check") =>
  String.fromCodePoint(Number(MaterialCommunityIcons.glyphMap[name]));

// Paper hides icons from the accessibility tree, so they are found only with this option.
const ICON_QUERY = { includeHiddenElements: true };

function renderChip(highlighted: boolean) {
  return renderWithProviders(
    <FilterChipButton
      text="Autohof Karlsruhe-Durlach Esso Tankstelle Rasthaus"
      accessibilityLabel="Tankstelle: Autohof"
      highlighted={highlighted}
      expanded={false}
      onPress={jest.fn()}
    />,
  );
}

describe("FilterChipButton", () => {
  it("wraps the label to at most CHIP_MAX_LINES lines", async () => {
    await renderChip(false);

    expect(screen.getByText(/Autohof Karlsruhe/).props.numberOfLines).toBe(CHIP_MAX_LINES);
  });

  it("shows the dropdown arrow always, the check mark only when highlighted", async () => {
    const { unmount } = await renderChip(false);
    expect(screen.getByText(glyph("menu-down"), ICON_QUERY)).toBeOnTheScreen();
    expect(screen.queryByText(glyph("check"), ICON_QUERY)).not.toBeOnTheScreen();
    unmount();

    await renderChip(true);
    expect(screen.getByText(glyph("menu-down"), ICON_QUERY)).toBeOnTheScreen();
    expect(screen.getByText(glyph("check"), ICON_QUERY)).toBeOnTheScreen();
  });
});
