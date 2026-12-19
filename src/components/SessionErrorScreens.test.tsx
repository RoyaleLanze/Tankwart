import { fireEvent, screen } from "@testing-library/react-native";

import { signOut } from "@/features/auth/api/authApi";
import { renderWithProviders } from "@/test/renderWithProviders";

import { SessionUnreachableScreen, VehiclesLoadErrorScreen } from "./SessionErrorScreens";

jest.mock("@/lib/supabase", () => ({ supabase: {} }));
jest.mock("@/features/auth/api/authApi", () => ({ signOut: jest.fn() }));
const mockUnsentCount = jest.fn();
jest.mock("@/features/refuelings/hooks/queueRefuelingMutation", () => ({
  useAllUnsentRefuelingCount: () => mockUnsentCount(),
  useUnsentRefuelingCount: () => mockUnsentCount(),
}));
const signOutMock = jest.mocked(signOut);

const CONFIRM_TITLE = "Abmelden?";
const UNSENT_TEXT = "2 Betankungen sind noch nicht gesendet und gehen beim Abmelden verloren.";
const MESSAGE = /Server ist gerade nicht erreichbar|konnten nicht geladen werden/;
const pressSignOut = () => fireEvent.press(screen.getByRole("button", { name: /Abmelden/ }));

describe.each([
  ["SessionUnreachableScreen", SessionUnreachableScreen],
  ["VehiclesLoadErrorScreen", VehiclesLoadErrorScreen],
])("%s", (_name, Screen) => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUnsentCount.mockReturnValue(0);
  });

  it("asks before signing out instead of signing out at once", async () => {
    await renderWithProviders(<Screen onRetry={jest.fn()} />);

    await pressSignOut();

    expect(screen.getByText(CONFIRM_TITLE)).toBeOnTheScreen();
    expect(signOutMock).not.toHaveBeenCalled();
  });

  it("names the unsent refuelings in the confirmation", async () => {
    mockUnsentCount.mockReturnValue(2);
    await renderWithProviders(<Screen onRetry={jest.fn()} />);

    await pressSignOut();

    expect(screen.getByText(UNSENT_TEXT)).toBeOnTheScreen();
    expect(screen.getByText(/warte auf eine Verbindung/)).toBeOnTheScreen();
    expect(screen.queryByText(/im Verlauf/)).toBeNull();
  });

  it("signs out only after the confirmation", async () => {
    signOutMock.mockResolvedValue(undefined);
    await renderWithProviders(<Screen onRetry={jest.fn()} />);

    await pressSignOut();
    await fireEvent.press(screen.getByTestId("sign-out-confirm"));

    expect(signOutMock).toHaveBeenCalledTimes(1);
  });

  it("locks the retry while signing out", async () => {
    signOutMock.mockReturnValue(new Promise(() => {}));
    const onRetry = jest.fn();
    await renderWithProviders(<Screen onRetry={onRetry} />);

    await pressSignOut();
    await fireEvent.press(screen.getByTestId("sign-out-confirm"));
    await fireEvent.press(screen.getByText("Erneut versuchen"));

    expect(onRetry).not.toHaveBeenCalled();
  });

  it("shows a failed sign-out beside the message until the retry clears it", async () => {
    signOutMock.mockRejectedValue(new Error("boom"));
    const onRetry = jest.fn();
    await renderWithProviders(<Screen onRetry={onRetry} />);

    await pressSignOut();
    await fireEvent.press(screen.getByTestId("sign-out-confirm"));
    expect(await screen.findByText(/Das hat nicht geklappt/)).toBeOnTheScreen();
    expect(screen.getByText(MESSAGE)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Erneut versuchen" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Das hat nicht geklappt/)).toBeNull();
  });
});
