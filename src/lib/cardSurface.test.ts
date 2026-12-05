import { cardSurface, darkTheme, lightTheme } from "./theme";

describe("cardSurface", () => {
  it("is surface with a subtle shadow in light mode", () => {
    expect(cardSurface(lightTheme)).toEqual({
      backgroundColor: lightTheme.colors.surface,
      elevation: 1,
    });
  });

  it("has no shadow in dark mode (token elevation-1 is none)", () => {
    expect(cardSurface(darkTheme)).toEqual({
      backgroundColor: darkTheme.colors.surface,
      elevation: 0,
    });
  });
});
