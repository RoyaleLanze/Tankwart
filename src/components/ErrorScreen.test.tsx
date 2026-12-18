import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { ErrorScreen } from "./ErrorScreen";

describe("ErrorScreen", () => {
  it("retries, and offers the secondary action beside it", async () => {
    const onRetry = jest.fn();
    const onSecondary = jest.fn();
    await renderWithProviders(
      <ErrorScreen
        message="Das hat nicht geklappt."
        onRetry={onRetry}
        secondaryAction={{ label: "Abmelden", onPress: onSecondary }}
      />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Erneut versuchen" }));
    await fireEvent.press(screen.getByRole("button", { name: "Abmelden" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onSecondary).toHaveBeenCalledTimes(1);
  });

  it("disables the secondary action while it runs, so a second tap does nothing", async () => {
    const onSecondary = jest.fn();
    await renderWithProviders(
      <ErrorScreen
        message="Das hat nicht geklappt."
        onRetry={jest.fn()}
        secondaryAction={{ label: "Abmelden", onPress: onSecondary, loading: true }}
      />,
    );

    await fireEvent.press(screen.getByText("Abmelden"));

    expect(onSecondary).not.toHaveBeenCalled();
  });
});
