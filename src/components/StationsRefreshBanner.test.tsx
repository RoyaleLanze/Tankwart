import { fireEvent, screen } from "@testing-library/react-native";

import { signOut } from "@/features/auth/api/authApi";
import { renderWithProviders } from "@/test/renderWithProviders";

import { StationsRefreshBanner } from "./StationsRefreshBanner";

jest.mock("@/lib/supabase", () => ({ supabase: {} }));
jest.mock("@/features/auth/api/authApi", () => ({ signOut: jest.fn() }));
const signOutMock = jest.mocked(signOut);

const MESSAGE = "Aktualisierung fehlgeschlagen, Preise von 09:52";
const SIGN_OUT_FAILED_TEXT = "Das hat nicht geklappt. Versuche es später erneut.";
const UNAUTHORIZED_MESSAGE = "Anmeldung nicht geprüft. Zeigt den letzten Stand.";

function renderBanner(code?: "unauthorized" | "network") {
  const onRetry = jest.fn();
  return renderWithProviders(
    <StationsRefreshBanner code={code} message={MESSAGE} onRetry={onRetry} retrying={false} />,
  ).then(() => onRetry);
}

describe("StationsRefreshBanner", () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([[undefined], ["network" as const]])(
    "offers only retry for the code %s",
    async (code) => {
      await renderBanner(code);

      expect(screen.getByText(MESSAGE)).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: /Erneut versuchen/ })).toBeOnTheScreen();
      expect(screen.queryByRole("button", { name: /Abmelden/ })).not.toBeOnTheScreen();
    },
  );

  it("offers signing out in addition to retry for unauthorized, with its own message", async () => {
    const onRetry = await renderBanner("unauthorized");

    expect(screen.getByText(UNAUTHORIZED_MESSAGE)).toBeOnTheScreen();
    expect(screen.queryByText(MESSAGE)).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: /Erneut versuchen/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    signOutMock.mockResolvedValue();
    await fireEvent.press(screen.getByRole("button", { name: /Abmelden/ }));
    expect(signOutMock).toHaveBeenCalledTimes(1);
  });

  it("shows why signing out failed instead of the message", async () => {
    signOutMock.mockRejectedValue(new Error("offline"));
    await renderBanner("unauthorized");

    await fireEvent.press(screen.getByRole("button", { name: /Abmelden/ }));

    expect(screen.getByText(SIGN_OUT_FAILED_TEXT)).toBeOnTheScreen();
    expect(screen.queryByText(UNAUTHORIZED_MESSAGE)).not.toBeOnTheScreen();
  });
});
