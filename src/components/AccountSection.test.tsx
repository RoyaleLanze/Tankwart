import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { AccountSection } from "./AccountSection";

const onDeleteAccount = jest.fn();
const deleteDialogProps = {
  visible: false,
  title: "Konto löschen?",
  message: "Alles weg.",
  isDeleting: false,
  onConfirm: jest.fn(),
  onDismiss: jest.fn(),
};

async function setup(error: string | null = null, unsentCount = 0) {
  const onSignOut = jest.fn();
  await renderWithProviders(
    <AccountSection
      email="a@b.de"
      onSignOut={onSignOut}
      isSigningOut={false}
      error={error}
      unsentCount={unsentCount}
      onDeleteAccount={onDeleteAccount}
      deleteDialogProps={deleteDialogProps}
    />,
  );
  return onSignOut;
}

async function openDialog() {
  await fireEvent.press(screen.getByText("Abmelden"));
  await screen.findByText("Abmelden?");
}

describe("AccountSection sign-out", () => {
  it("asks first and does not sign out on the tap", async () => {
    const onSignOut = await setup();

    await openDialog();

    expect(onSignOut).not.toHaveBeenCalled();
  });

  it("signs out after confirming", async () => {
    const onSignOut = await setup();

    await openDialog();
    await fireEvent.press(screen.getByTestId("sign-out-confirm"));

    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("does nothing on cancel", async () => {
    const onSignOut = await setup();

    await openDialog();
    await fireEvent.press(screen.getByText("Abbrechen"));

    expect(onSignOut).not.toHaveBeenCalled();
  });

  it("names the refuelings not sent yet, which signing out drops", async () => {
    await setup(null, 2);

    await openDialog();

    expect(screen.getByText(/2.Betankungen sind noch nicht gesendet/)).toBeOnTheScreen();
  });

  it("names none when all are sent", async () => {
    await setup();

    await openDialog();

    expect(screen.queryByText(/noch nicht gesendet/)).toBeNull();
  });

  it("still shows the sign-out error", async () => {
    await setup("Keine Verbindung");

    expect(screen.getByText("Keine Verbindung")).toBeOnTheScreen();
  });
});

describe("AccountSection delete account", () => {
  it("offers the entry and passes the tap on", async () => {
    await setup();

    await fireEvent.press(screen.getByText("Konto löschen"));

    expect(onDeleteAccount).toHaveBeenCalledTimes(1);
  });
});
