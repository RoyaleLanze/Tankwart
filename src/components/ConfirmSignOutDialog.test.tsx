import { screen, userEvent } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { ConfirmSignOutDialog } from "./ConfirmSignOutDialog";

async function setup(unsentCount: number) {
  const onConfirm = jest.fn();
  const onDismiss = jest.fn();
  await renderWithProviders(
    <ConfirmSignOutDialog
      visible
      onConfirm={onConfirm}
      onDismiss={onDismiss}
      unsentCount={unsentCount}
    />,
  );
  return { onConfirm, onDismiss };
}

describe("ConfirmSignOutDialog", () => {
  it("names the draft that is lost when nothing waits to be sent", async () => {
    await setup(0);

    expect(screen.getByText(/zum Beispiel eine angefangene Betankung/)).toBeOnTheScreen();
    expect(screen.queryByText(/noch nicht gesendet/)).toBeNull();
  });

  it("names one unsent refueling first and says to wait for it", async () => {
    await setup(1);

    expect(
      screen.getByText("1 Betankung ist noch nicht gesendet und geht beim Abmelden verloren."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Brich ab und warte, bis sie gesendet ist.")).toBeOnTheScreen();
    expect(screen.queryByText(/zum Beispiel/)).toBeNull();
  });

  it("names several unsent refuelings in the plural", async () => {
    await setup(3);

    expect(screen.getByText(/^3.Betankungen sind noch nicht gesendet/)).toBeOnTheScreen();
    expect(screen.getByText("Brich ab und warte, bis sie gesendet sind.")).toBeOnTheScreen();
  });

  it("cancels without signing out", async () => {
    const { onConfirm, onDismiss } = await setup(2);

    await userEvent.press(screen.getByRole("button", { name: "Abbrechen" }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
