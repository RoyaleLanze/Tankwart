import { screen, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import type { ReceiptFieldModel } from "@/features/refuelings/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { ReceiptField } from "./ReceiptField";

const model: ReceiptFieldModel = {
  hasPhoto: false,
  uri: null,
  isLoading: false,
  loadFailed: false,
  cameraProblem: "denied",
  hasPendingChange: false,
  onTake: jest.fn(),
  onRemove: jest.fn(),
  onOpenSettings: jest.fn(),
};

describe("ReceiptField", () => {
  it("shows the denied camera hint and the settings button above the take button", async () => {
    await renderWithProviders(<ReceiptField {...model} disabled={false} />);

    const region = screen.getByTestId("receipt-hints");
    const inRegion = within(region);
    const actions = screen.getByText("Foto aufnehmen", { exact: true });

    expect(inRegion.getByText(/Ohne Zugriff auf die Kamera/)).toBeTruthy();
    expect(inRegion.getByText("Einstellungen öffnen")).toBeTruthy();
    expect(inRegion.queryByText("Foto aufnehmen")).toBeNull();
    const siblings = region.parent?.children ?? [];
    const actionsRow = siblings[siblings.length - 1];
    expect(siblings.indexOf(region)).toBe(siblings.length - 2);
    expect(within(actionsRow as typeof region).getByText("Foto aufnehmen")).toBe(actions);
  });

  it("keeps an empty live region mounted without adding a gap", async () => {
    await renderWithProviders(<ReceiptField {...model} cameraProblem={null} disabled={false} />);

    const region = screen.getByTestId("receipt-hints");

    expect(StyleSheet.flatten(region.props.style).marginTop).toBeLessThan(0);
  });

  it("adds no negative margin while a hint is shown", async () => {
    await renderWithProviders(<ReceiptField {...model} disabled={false} />);

    const region = screen.getByTestId("receipt-hints");

    expect(StyleSheet.flatten(region.props.style).marginTop).toBeUndefined();
  });
});
