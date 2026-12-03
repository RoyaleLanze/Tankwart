import { screen } from "@testing-library/react-native";

import { lightTheme } from "@/lib/theme";
import { renderWithProviders } from "@/test/renderWithProviders";

import { ThemedRefreshControl } from "./ThemedRefreshControl";

// The jest setup renders RefreshControl as a bare host node without its props; this stand-in
// keeps them so the test can read what the component hands to it.
jest.mock("react-native/Libraries/Components/RefreshControl/RefreshControl", () => ({
  __esModule: true,
  default: "RefreshControlStub",
}));

describe("ThemedRefreshControl", () => {
  it("passes refreshing and onRefresh through and takes its colors from the theme", async () => {
    const onRefresh = jest.fn();
    await renderWithProviders(
      <ThemedRefreshControl testID="refresh" refreshing onRefresh={onRefresh} />,
    );

    const { props } = screen.getByTestId("refresh");

    expect(props.refreshing).toBe(true);
    expect(props.onRefresh).toBe(onRefresh);
    expect(props.colors).toEqual([lightTheme.colors.primary]);
    expect(props.progressBackgroundColor).toBe(lightTheme.colors.surface);
  });
});
