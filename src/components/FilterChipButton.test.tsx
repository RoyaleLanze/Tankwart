import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { StyleSheet } from "react-native";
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
    await unmount();

    await renderChip(true);
    expect(screen.getByText(glyph("menu-down"), ICON_QUERY)).toBeOnTheScreen();
    expect(screen.getByText(glyph("check"), ICON_QUERY)).toBeOnTheScreen();
  });
});

describe("defaultText", () => {
  async function renderWithDefault(highlighted: boolean, defaultText?: string) {
    const view = await renderWithProviders(
      <FilterChipButton
        text="Aral"
        defaultText={defaultText}
        accessibilityLabel="Tankstelle: Aral"
        highlighted={highlighted}
        expanded={false}
        onPress={jest.fn()}
      />,
    );
    // Hidden copies count too: the copy is meant to be invisible.
    return { ...view, copies: view.queryAllByText("Alle Tankstellen", ICON_QUERY) };
  }

  it("adds an invisible copy of the default text that screen readers skip", async () => {
    const { copies, queryByText, getByText } = await renderWithDefault(true, "Alle Tankstellen");

    expect(copies).toHaveLength(1);
    expect(queryByText("Alle Tankstellen")).not.toBeOnTheScreen();
    expect(getByText("Aral")).toBeOnTheScreen();
    expect((await renderWithDefault(true)).copies).toHaveLength(0);
  });

  it("takes the width of the check mark off the copy only while the check mark is shown", async () => {
    const checked = await renderWithDefault(true, "Alle Tankstellen");
    expect(StyleSheet.flatten(checked.copies[0].props.style).marginRight).toBeLessThan(0);
    await checked.unmount();

    const plain = await renderWithDefault(false, "Alle Tankstellen");
    expect(StyleSheet.flatten(plain.copies[0].props.style).marginRight).toBeUndefined();
  });
});
