import { screen, userEvent } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import NotFoundScreen from "@/app/+not-found";

const mockReplace = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ replace: mockReplace }) }));

describe("NotFoundScreen", () => {
  it("says the page does not exist and leads to the start screen", async () => {
    await renderWithProviders(<NotFoundScreen />);

    expect(screen.getByText("Diese Seite gibt es nicht.")).toBeTruthy();
    await userEvent.press(screen.getByText("Zur Startseite"));

    expect(mockReplace).toHaveBeenCalledWith("/");
  });
});
