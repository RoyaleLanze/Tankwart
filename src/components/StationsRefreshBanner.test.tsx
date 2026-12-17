import { fireEvent, screen } from "@testing-library/react-native";

import { signOut } from "@/features/auth/api/authApi";
import { renderWithProviders } from "@/test/renderWithProviders";

import { StationsRefreshBanner } from "./StationsRefreshBanner";

jest.mock("@/lib/supabase", () => ({ supabase: {} }));
jest.mock("@/features/auth/api/authApi", () => ({ signOut: jest.fn() }));
const mockUnsentCount = jest.fn();
jest.mock("@/features/refuelings/hooks/queueRefuelingMutation", () => ({
  useUnsentRefuelingCount: () => mockUnsentCount(),
}));
const signOutMock = jest.mocked(signOut);

const MESSAGE = "Aktualisierung fehlgeschlagen, Preise von 09:52";
const SIGN_OUT_FAILED_TEXT = "Das hat nicht geklappt. Versuche es später erneut.";
const UNAUTHORIZED_MESSAGE = "Anmeldung konnte nicht geprüft werden. Preise von 09:52.";
const CONFIRM_TITLE = "Abmelden?";

function renderBanner(code?: "unauthorized" | "network") {
  const onRetry = jest.fn();
  return renderWithProviders(
    <StationsRefreshBanner
      code={code}
      message={MESSAGE}
      time="09:52"
      onRetry={onRetry}
      retrying={false}
    />,
  ).then(() => onRetry);
}

const pressSignOut = () => fireEvent.press(screen.getByRole("button", { name: /Abmelden/ }));

describe("StationsRefreshBanner", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUnsentCount.mockReturnValue(0);
  });

  it.each([[undefined], ["network" as const]])(
    "offers only retry for the code %s",
    async (code) => {
      await renderBanner(code);

      expect(screen.getByText(MESSAGE)).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: /Erneut versuchen/ })).toBeOnTheScreen();
      expect(screen.queryByRole("button", { name: /Abmelden/ })).not.toBeOnTheScreen();
    },
  );

  it("offers signing out in addition to retry for unauthorized, with the time of the prices", async () => {
    const onRetry = await renderBanner("unauthorized");

    expect(screen.getByText(UNAUTHORIZED_MESSAGE)).toBeOnTheScreen();
    expect(screen.queryByText(MESSAGE)).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: /Erneut versuchen/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("asks before signing out, and signs out only after the confirmation", async () => {
    signOutMock.mockResolvedValue();
    await renderBanner("unauthorized");

    await pressSignOut();
    expect(await screen.findByText(CONFIRM_TITLE)).toBeOnTheScreen();
    expect(signOutMock).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId("sign-out-confirm"));
    expect(signOutMock).toHaveBeenCalledTimes(1);
  });

  it("names the refuelings not sent yet in the confirmation", async () => {
    mockUnsentCount.mockReturnValue(2);
    await renderBanner("unauthorized");

    await pressSignOut();

    expect(await screen.findByText(/2 Betankungen/)).toBeOnTheScreen();
  });

  it("shows why signing out failed instead of the message, and clears it on retry", async () => {
    signOutMock.mockRejectedValue(new Error("offline"));
    const onRetry = await renderBanner("unauthorized");

    await pressSignOut();
    await fireEvent.press(await screen.findByTestId("sign-out-confirm"));

    expect(await screen.findByText(SIGN_OUT_FAILED_TEXT)).toBeOnTheScreen();
    expect(screen.queryByText(UNAUTHORIZED_MESSAGE)).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /Erneut versuchen/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText(UNAUTHORIZED_MESSAGE)).toBeOnTheScreen();
  });
});
