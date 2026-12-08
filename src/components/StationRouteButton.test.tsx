import { screen, userEvent } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { StationRouteButton } from "./StationRouteButton";

function renderButton(failed: boolean, onPress = jest.fn(), onDismissFailure = jest.fn()) {
  return renderWithProviders(
    <StationRouteButton
      stationName="ARAL"
      onPress={onPress}
      failed={failed}
      onDismissFailure={onDismissFailure}
    />,
  );
}

describe("StationRouteButton", () => {
  it("is spoken starting with its label, then the station, with a hint, and calls onPress", async () => {
    const onPress = jest.fn();
    await renderButton(false, onPress);

    await userEvent.press(screen.getByRole("button", { name: "Route in Karten öffnen, ARAL" }));

    expect(screen.getByText("Route")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Route in Karten öffnen, ARAL" })).toHaveProp(
      "accessibilityHint",
      "Öffnet die Karten-App",
    );
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("tells the user if no map app could open the route", async () => {
    await renderButton(true);

    expect(screen.getByText(/Route konnte nicht geöffnet werden/)).toBeOnTheScreen();
  });

  it("dismisses the message with OK", async () => {
    const onDismissFailure = jest.fn();
    await renderButton(true, jest.fn(), onDismissFailure);

    await userEvent.press(screen.getByText("OK"));

    // Paper also calls onDismiss after the action; dismissing twice is harmless.
    expect(onDismissFailure).toHaveBeenCalled();
  });

  it("shows no message while nothing failed", async () => {
    await renderButton(false);

    expect(screen.queryByText(/Route konnte nicht geöffnet werden/)).not.toBeOnTheScreen();
  });
});
