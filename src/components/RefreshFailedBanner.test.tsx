import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { RefreshFailedBanner } from "./RefreshFailedBanner";

const MESSAGE = "Aktualisieren hat nicht geklappt.";

describe("RefreshFailedBanner", () => {
  it("calls onRetry when the button is pressed", async () => {
    const onRetry = jest.fn();
    await renderWithProviders(<RefreshFailedBanner message={MESSAGE} onRetry={onRetry} />);

    expect(screen.getByText(MESSAGE)).toBeOnTheScreen();
    fireEvent.press(screen.getByRole("button", { name: "Erneut versuchen" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("disables the button while a retry runs, so a second tap does nothing", async () => {
    const onRetry = jest.fn();
    await renderWithProviders(<RefreshFailedBanner message={MESSAGE} onRetry={onRetry} retrying />);

    const button = screen.getByRole("button", { name: "Erneut versuchen" });
    expect(button).toBeDisabled();
    fireEvent.press(button);
    expect(onRetry).not.toHaveBeenCalled();
  });
});
