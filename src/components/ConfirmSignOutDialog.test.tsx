import type { ComponentProps } from "react";
import { screen, userEvent } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { ConfirmSignOutDialog } from "./ConfirmSignOutDialog";

async function setup(
  unsentCount: number,
  unsentHintKey?: ComponentProps<typeof ConfirmSignOutDialog>["unsentHintKey"],
) {
  const onConfirm = jest.fn();
  const onDismiss = jest.fn();
  await renderWithProviders(
    <ConfirmSignOutDialog
      visible
      onConfirm={onConfirm}
      onDismiss={onDismiss}
      unsentCount={unsentCount}
      unsentHintKey={unsentHintKey}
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

  it("names one unsent refueling first, then the hint, then the draft warning", async () => {
    await setup(1);

    expect(
      screen.getByText("1 Betankung ist noch nicht gesendet und geht beim Abmelden verloren."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Brich ab und prüfe sie im Verlauf.")).toBeOnTheScreen();
    expect(screen.getByText(/zum Beispiel eine angefangene Betankung/)).toBeOnTheScreen();
  });

  it("names several unsent refuelings in the plural", async () => {
    await setup(3);

    expect(screen.getByText(/^3.Betankungen sind noch nicht gesendet/)).toBeOnTheScreen();
    expect(screen.getByText("Brich ab und prüfe sie im Verlauf.")).toBeOnTheScreen();
  });

  it("takes another hint when there is no history to check the refuelings in", async () => {
    await setup(2, "auth.signOutUnsentHintOffline");

    expect(screen.getByText(/warte auf eine Verbindung, dann werden sie/)).toBeOnTheScreen();
    expect(screen.queryByText(/im Verlauf/)).toBeNull();
  });

  it("cancels without signing out", async () => {
    const { onConfirm, onDismiss } = await setup(2);

    await userEvent.press(screen.getByRole("button", { name: "Abbrechen" }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
