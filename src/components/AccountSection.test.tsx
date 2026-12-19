import { fireEvent, screen } from "@testing-library/react-native";

import { i18n } from "@/lib/i18n";
import { renderWithProviders } from "@/test/renderWithProviders";

import { AccountSection } from "./AccountSection";

type Options = {
  error?: string | null;
  unsentCount?: number;
  isDeleting?: boolean;
  deleteVisible?: boolean;
};

async function setup({
  error = null,
  unsentCount = 0,
  isDeleting = false,
  deleteVisible = false,
}: Options = {}) {
  const onSignOut = jest.fn();
  const onDeleteAccount = jest.fn();
  await renderWithProviders(
    <AccountSection
      email="a@b.de"
      onSignOut={onSignOut}
      isSigningOut={false}
      error={error}
      unsentCount={unsentCount}
      onDeleteAccount={onDeleteAccount}
      deleteDialogProps={{
        visible: deleteVisible,
        title: "Konto löschen?",
        message: "Alles weg.",
        isDeleting,
        onConfirm: jest.fn(),
        onDismiss: jest.fn(),
      }}
    />,
  );
  return { onSignOut, onDeleteAccount };
}

async function openDialog() {
  await fireEvent.press(screen.getByText("Abmelden"));
  await screen.findByText("Abmelden?");
}

describe("AccountSection sign-out", () => {
  it("asks first and does not sign out on the tap", async () => {
    const { onSignOut } = await setup();

    await openDialog();

    expect(onSignOut).not.toHaveBeenCalled();
  });

  it("signs out after confirming", async () => {
    const { onSignOut } = await setup();

    await openDialog();
    await fireEvent.press(screen.getByTestId("sign-out-confirm"));

    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("does nothing on cancel", async () => {
    const { onSignOut } = await setup();

    await openDialog();
    await fireEvent.press(screen.getByText("Abbrechen"));

    expect(onSignOut).not.toHaveBeenCalled();
  });

  it("names the refuelings not sent yet, which signing out drops", async () => {
    await setup({ unsentCount: 2 });

    await openDialog();

    expect(screen.getByText(/2.Betankungen sind noch nicht gesendet/)).toBeOnTheScreen();
  });

  it("names none when all are sent", async () => {
    await setup();

    await openDialog();

    expect(screen.queryByText(/noch nicht gesendet/)).toBeNull();
  });

  it("still shows the sign-out error", async () => {
    await setup({ error: "Keine Verbindung" });

    expect(screen.getByText("Keine Verbindung")).toBeOnTheScreen();
  });
});

describe("AccountSection delete account", () => {
  it("offers the entry and passes the tap on", async () => {
    const { onDeleteAccount } = await setup();

    await fireEvent.press(screen.getByText("Konto löschen"));

    expect(onDeleteAccount).toHaveBeenCalledTimes(1);
  });

  it("disables the sign-out button while the account is being deleted", async () => {
    const { onSignOut } = await setup({ isDeleting: true });

    await fireEvent.press(screen.getByText("Abmelden"));

    expect(onSignOut).not.toHaveBeenCalled();
    expect(screen.queryByText("Abmelden?")).toBeNull();
  });

  it("does not pass the tap on while the account is being deleted", async () => {
    const { onDeleteAccount } = await setup({ isDeleting: true });

    await fireEvent.press(screen.getByText("Konto löschen"));

    expect(onDeleteAccount).not.toHaveBeenCalled();
  });

  it("names the refuelings not sent yet in the delete dialog", async () => {
    await setup({ unsentCount: 2, deleteVisible: true });

    expect(
      screen.getByText(
        "2\u00A0Betankungen sind noch nicht gesendet und gehen beim Löschen verloren. Brich ab und prüfe sie im Verlauf.",
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText("Alles weg.")).toBeOnTheScreen();
  });

  it("uses the singular for one unsent refueling", async () => {
    await setup({ unsentCount: 1, deleteVisible: true });

    expect(
      screen.getByText(
        "1\u00A0Betankung ist noch nicht gesendet und geht beim Löschen verloren. Brich ab und prüfe sie im Verlauf.",
      ),
    ).toBeOnTheScreen();
  });

  describe("in English", () => {
    beforeAll(() => i18n.changeLanguage("en"));
    afterAll(() => i18n.changeLanguage("de"));

    it("uses the singular for one unsent refueling", async () => {
      await setup({ unsentCount: 1, deleteVisible: true });

      expect(
        screen.getByText(
          "1\u00A0refuelling has not been sent yet and is lost when you delete the account. Cancel and check it in your history.",
        ),
      ).toBeOnTheScreen();
    });

    it("uses the plural for two unsent refuelings", async () => {
      await setup({ unsentCount: 2, deleteVisible: true });

      expect(
        screen.getByText(
          "2\u00A0refuellings have not been sent yet and are lost when you delete the account. Cancel and check them in your history.",
        ),
      ).toBeOnTheScreen();
    });
  });

  it("shows only the plain message when all are sent", async () => {
    await setup({ deleteVisible: true });

    expect(screen.getByText("Alles weg.")).toBeOnTheScreen();
    expect(screen.queryByText(/noch nicht gesendet/)).toBeNull();
  });
});
