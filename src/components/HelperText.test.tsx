import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { HelperText } from "./HelperText";

describe("HelperText", () => {
  it("leaves the font scale unlimited, so text and line height grow together", async () => {
    await renderWithProviders(<HelperText type="info">Ab diesem Stand</HelperText>);

    expect(screen.getByText("Ab diesem Stand").props.maxFontSizeMultiplier).toBe(0);
  });
});
