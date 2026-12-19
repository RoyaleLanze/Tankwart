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

  it("keeps the message beside a second error and can lock the retry", async () => {
    const onRetry = jest.fn();
    await renderWithProviders(
      <ErrorScreen
        message="Der Server ist nicht erreichbar."
        secondaryError="Abmelden hat nicht geklappt."
        onRetry={onRetry}
        retryDisabled
      />,
    );

    await fireEvent.press(screen.getByText("Erneut versuchen"));

    expect(screen.getByText("Der Server ist nicht erreichbar.")).toBeOnTheScreen();
    expect(screen.getByText("Abmelden hat nicht geklappt.")).toBeOnTheScreen();
    expect(onRetry).not.toHaveBeenCalled();
  });
});
