import { screen, userEvent } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { EmptyStations } from "./EmptyStations";

const VIEW = {
  kind: "empty" as const,
  fetchedAt: new Date(2026, 11, 3, 9),
  refreshing: false,
  refreshFailed: false,
};

function renderEmpty(overrides: Partial<typeof VIEW> = {}, onRefresh = jest.fn()) {
  return renderWithProviders(
    <EmptyStations
      view={{ ...VIEW, ...overrides }}
      radiusKm={5}
      approximate={false}
      onRadiusChange={jest.fn()}
      onRetry={jest.fn()}
      onRefresh={onRefresh}
    />,
  );
}

/** The host ScrollView around the message: the one the finger pulls down. */
function scrollArea() {
  let node = screen.getByText(/keine Tankstellen/).parent;
  while (node && node.type !== "RCTScrollView") node = node.parent;
  if (!node) throw new Error("no ScrollView around the empty message");
  return node;
}

describe("EmptyStations", () => {
  it("starts a refresh when the empty screen is pulled down", async () => {
    const onRefresh = jest.fn();
    await renderEmpty({}, onRefresh);

    await userEvent.setup().pullToRefresh(scrollArea());

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("shows the pull spinner while a refresh runs", async () => {
    await renderEmpty({ refreshing: true });

    expect(scrollArea().props.refreshControl.props.refreshing).toBe(true);
  });
});
